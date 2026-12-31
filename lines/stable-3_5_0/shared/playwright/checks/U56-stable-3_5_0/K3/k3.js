// U56 "Emails management" on stable-3_5_0, claim check chunk K3: an email's window and "Edit Template" (their field tables;
// Rules 9 to 15; register A4, OPS1, the retired OMP1), on OJS, OMP and OPS. Entry script of the chunk.
// Two scripts make the chunk: this one, and carried.js beside it (the phases taken over from main; its own header has its
// run line). This one also requires U34-stable-3_5_0/K1/lib.js (a decision pressed and read), U03-stable-3_5_0/K2/lib.js
// (an email change asked for) and the version's page objects; none of them runs anything when required.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U56-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=disc,mast \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U56-stable-3_5_0/K3/k3.js
// PART (comma separated; default all, in this order). Every part seeds its own scratch context, so any part runs alone.
//   disc     td7, td11: the "Discussion (…)" windows; the messages of "Add discussion", "Assign" and "Notify" per stage;
//            "Beta test" (and "Aardvark", "Zulu") added: its place at once, reopened, reloaded; the lists afterwards
//   mast     td8, OMP1 (OJS OMP): "User Role Masthead Visibility Update Notification" edited, saved, reopened, reloaded
//   fresh    a journal made on "Create Journal": the discussion windows, a one-template email, "Add Template"
//   outside  td9: "Password Reset Confirm", "Change Email Address Invitation" (OJS OMP) and "Validate Email (Site)"
//            reworded; each asked for on the journal's pages, another journal's and the site's (the validation server)
//   search   td5: the "Search" of "Insert Content" sampled every 20 ms: typed, Enter, emptied by key, "×", "{$", "("
//   ways     Rule 15: every way out of both windows, the caret in a one-line box, in the body, and in neither
//   axes     Rule 13's ends (spaces, 255 and 256, long subject), "Jump to next error", an unchanged default saved, "Save"
//            pressed twice, one name used twice, the body's buttons
//   two      two form languages: an existing template's emptied English box, a French name of 256
//   levels   every manager-level role and a Site Administrator with no role there: open, edit, add, save
//   review   (OJS OMP) an added template for every email that takes several: which sending windows list it (Rules 9, 12);
//            an edited "Review Request" in "Add Reviewer" and in the email; "Review Confirm" and "Submission Saved for
//            Later", sent with no window
//   decide   the same added templates in every decision's wizard
//   titles   A4: "Add Template" pressed in every email's window that has it: the title over the empty form
//   french   (OPS) OPS1 with the manager's screens in French: the initials row of the "Signature" and of "Edit Template"
// No assertions: every screen is <part>-<label>-<run>-<app>.json (and .png), a part's reads <part>-facts-<run>-<app>.json;
// a step that throws leaves a FAILED line and an entry in the part's `failed`, and the process still ends with 0.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql, note} = require('../../../probe');
const LINE = path.join(__dirname, '../../../../..');
const pages = (f) => require(path.join(LINE, 'shared/playwright/pages', f));

const ALL = ['disc', 'mast', 'fresh', 'outside', 'search', 'ways', 'axes', 'two', 'levels', 'review', 'decide', 'titles', 'french'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 45000;
const log = (...a) => console.log(...a);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// When the full-screen spinner shows and goes, and each "Saved", with their times.
const WATCH = () => {
    window.__k3 = {spin: [], on: null};
    const go = () => new MutationObserver(() => {
        const s = !!document.querySelector('.fixed.inset-0.bg-opacity-75');
        if (s && window.__k3.on === null) window.__k3.on = performance.now();
        if (!s && window.__k3.on !== null) { window.__k3.spin.push(Math.round(performance.now() - window.__k3.on)); window.__k3.on = null; }
    }).observe(document.documentElement, {childList: true, subtree: true});
    if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {ManageEmailsPage, WorkflowEmailsSettingsPage} = pages('EmailsPages.js');
    const MANY = isOPS ? 'Submission Accepted' : 'Review Request';
    const ONE = isOPS ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation';
    const MAST = 'User Role Masthead Visibility Update Notification';
    const DISCS = isOPS ? ['Discussion (Production)'] : ['Discussion (Submission)', 'Discussion (Review)', 'Discussion (Copyediting)', 'Discussion (Production)'];
    const sections = isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {};

    async function context(letter, people, extra = {}) {
        const t = tag(`u56vk3${letter}`);
        const users = Object.entries(people).map(([k, [roles, givenName, familyName]]) => ({username: `${t}${k}`, roles, givenName, familyName}));
        const {context: ctx, ...rest} = extra;
        const r = await app.api.createContext({tag: t, context: {name: `K3 ${letter} ${t}`, acronym: 'KTH', contactName: 'Cora Contact', contactEmail: `${t}ct@mail.test`, ...(ctx || {})}, ...sections, ...rest, users});
        return {t, id: r.contextId, name: `K3 ${letter} ${t}`, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), mail: (k) => `${t}${k}@mail.test`, n: (k) => people[k].slice(1).join(' ')};
    }

    /** One part: a browser, its facts, a step that keeps going, a snapshot, a sign-in. */
    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const F = {part: name, failed: {}};
        const {page, context: bctx, close} = await launch(app);
        await bctx.addInitScript(WATCH);
        const dialogs = [], errors = [];
        page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
        page.on('pageerror', (e) => errors.push(`uncaught ${flat(e.message, 200)}`));
        page.on('console', (m) => { if (m.type() === 'error' && /Error:/.test(m.text())) errors.push(flat(m.text(), 220)); });
        const k = {page, bctx, F, dialogs, errors,
            step: async (label, f) => { try { const v = await f(); if (v !== undefined) F[label] = v; log(`[${app.name} ${name} ${label}]`, flat(JSON.stringify(v), 900)); return v; } catch (e) { log(`[${app.name} ${name} ${label} FAILED]`, flat(e.stack || e, 500)); F.failed[label] = String(e.stack || e).slice(0, 1200); await k.snap(`FAILED-${slug(label)}`).catch(() => {}); return null; } finally { record(`${name}-facts`, F); } },
            snap: async (label, extra) => { const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message)})); record(`${name}-${label}`, {...s, ...(extra ? {read: extra} : {})}); await shot(page, `${name}-${label}`).catch(() => {}); return s; },
            as: async (C, who) => { await signIn(page, C.u(who), {contextPath: C.t}); await idle(page); }};
        log(`== ${app.name} ${name}`);
        try { await fn(k); } catch (e) { log(`[${app.name} ${name} FAILED]`, flat(e.stack || e, 500)); F.failed.part = String(e.stack || e).slice(0, 1200); await k.snap('FAILED-part').catch(() => {}); } finally { F.dialogs = dialogs; F.errors = errors; record(`${name}-facts`, F); await close(); }
    }

    // ------------------------------------------------------------------ reads of the two windows
    const manage = (k, C) => new ManageEmailsPage(k.page, C.t);
    const visibleWindows = (page) => page.locator('[role="dialog"]:visible').evaluateAll((ds) => ds.map((d) => ((d.querySelector('h1, h2') || {}).innerText || '').trim()));
    /** "Edit Template" as shown: its boxes, messages, footer. */
    const readForm = (page) => page.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => x.querySelector('form.manageEmails__templateForm, .manageEmails__templateForm')).pop();
        if (!d) return {open: false};
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const boxes = Object.fromEntries([...d.querySelectorAll('input[type=text], input:not([type])')].map((i) => [i.name, vis(i) ? i.value : `(hidden) ${i.value}`]));
        for (const e of (window.tinymce ? window.tinymce.get() : [])) if (/editEmailTemplate-body/.test(e.id)) boxes[e.id.replace('editEmailTemplate-', '')] = e.getContent();
        const err = (e) => ({field: t((e.closest('.pkpFormField') || e).querySelector('.pkpFormFieldLabel')), message: t(e)});
        const save = [...d.querySelectorAll('button')].filter(vis).find((b) => /^Save$/.test(b.innerText.trim()));
        return {open: true, title: t(d.querySelector('h1, h2')), boxes, errors: [...d.querySelectorAll('.pkpFieldError')].filter(vis).map(err), footer: t(d.querySelector('.pkpFormErrors')) , saveGreyed: save ? save.disabled : null, status: [...d.querySelectorAll('[role=status]')].map(t).filter(Boolean)};
    });
    /** Press "Save" and say what happened: the answer, the notices, the window. */
    async function pressSave(k, label) {
        const {page} = k, m = manage(k, {t: ''}), t0 = Date.now(); const calls = [];
        const on = async (r) => { if (/\/api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET') calls.push({status: r.status(), body: r.status() === 200 ? undefined : flat(await r.text().catch(() => ''), 300)}); };
        page.on('response', on);
        const greyed = await m.templateSaveButton().isDisabled();
        if (!greyed) await m.templateSaveButton().click();
        const saw = await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog] [role=status]')].some((e) => /Saved/.test(e.textContent)), null, {timeout: 2500}).then(() => Date.now() - t0).catch(() => null);
        const gone = saw === null ? null : await m.templateWindow().waitFor({state: 'hidden', timeout: 5000}).then(() => Date.now() - t0).catch(() => null);
        await sleep(700); await idle(page); page.off('response', on);
        const s = label ? await k.snap(label) : await screen(page);
        return {greyed, calls, savedAt: saw, closedAt: gone, notices: s.notices, form: gone === null ? await readForm(page) : 'closed'};
    }
    async function addTemplate(k, m, win, name, subject, body) {
        await m.openAddTemplate(win); await m.nameBox().fill(name); await m.subjectBox().fill(subject); await m.typeBody(body);
        return pressSave(k);
    }

    // ------------------------------------------------------------------ disc: td7, td11
    await part('disc', async (k) => {
        const {page} = k, C = await context('d', {mg: [['manager'], 'Mona', 'Manager'], au: [['author'], 'Ada', 'Author'], se: [['sectionEditor'], 'Sam', 'Section']});
        const mk = async (n, decisions) => { const r = await app.api.createSubmission({tag: `${C.t}${n}`, context: C.t, submitter: C.u('au'), title: `K3 ${n} ${C.t}`, participants: [{username: C.u('se'), role: 'sectionEditor'}], ...(decisions ? {decisions} : {})}); return {id: r.submissionId, rounds: r.reviewRounds || []}; };
        const S = isOPS ? {Production: await mk('p')} : {Submission: await mk('s'), ...(isOMP ? {'Internal Review': await mk('i', ['sendInternalReview'])} : {}), Review: await mk('r', ['sendExternalReview']), Copyediting: await mk('c', ['sendExternalReview', 'accept']), Production: await mk('p', ['sendExternalReview', 'accept', 'sendToProduction'])};
        k.F.context = C.t;
        const key = (stage) => { const id = {Submission: 1, 'Internal Review': 2, Review: 3, Copyediting: 4, Production: 5}[stage]; const r = S[stage].rounds.find((x) => x.stageId === id); return id === 2 || id === 3 ? `workflow_${id}_${r ? r.id : ''}` : `workflow_${id}`; };
        const {ParticipantsPanel, AssignParticipantWindow, NotifyWindow} = pages('StageParticipantsPages.js');
        await k.as(C, 'mg'); const m = manage(k, C);
        for (const n of DISCS) await k.step(`window ${n}`, async () => {
            await m.goto(); await page.evaluate(() => { window.__k3.spin = []; }); const {window: win} = await m.openEmail(n, {search: false});
            const o = {rows: await m.templateRowsRead(win), text: await m.windowParagraphs(win), spinnerMs: await page.evaluate(() => window.__k3.spin)}; await k.snap(`window-${slug(n)}`, o); return o;
        });
        /** The predefined messages of the stage's three windows. */
        const offered = async (stage, label) => {
            const o = {}; const url = app.url(`/index.php/${C.t}/dashboard/editorial?workflowSubmissionId=${S[stage].id}&workflowMenuKey=${key(stage)}`);
            const opts = (root) => root.locator('select[name="template"] option').evaluateAll((e) => e.map((x) => x.text.trim()));
            const open = async () => { await page.goto('about:blank'); await page.goto(url); await page.locator('[id^="component-grid-queries-queriesgrid"]').first().waitFor({timeout: T}); await idle(page); await sleep(500); };
            await open(); await page.locator('[id^="component-grid-queries-queriesgrid"]').first().getByRole('link', {name: 'Add discussion', exact: true}).click();
            const f = page.locator('[role="dialog"]').filter({has: page.locator('form#queryForm, form[id*="query" i]')}).last(); await f.locator('select[name="template"]').waitFor({timeout: T}); await idle(page);
            o['Add discussion'] = await opts(f); await k.snap(`${label}-add-discussion`, o); 
            await open(); const p = new ParticipantsPanel(page, C.t, isOPS ? {publicationGroup: 'Preprint'} : {}); await p.openAssign(); const a = new AssignParticipantWindow(page); await a.expectOpen(); await idle(page); o.Assign = await a.templateOptions(); await k.snap(`${label}-assign`, o);
            await open(); await p.openNotify(C.n('se')); const w = new NotifyWindow(page); await w.expectOpen(); await idle(page); o.Notify = await w.templateOptions(); await k.snap(`${label}-notify`, o);
            return o;
        };
        for (const st of Object.keys(S)) await k.step(`messages ${st}`, () => offered(st, `messages-${slug(st)}`));
        await k.step('td11 add', async () => {
            const o = {}; await m.goto(); let {window: win} = await m.openEmail('Discussion (Production)', {search: false}); const names = async (w) => (await m.templateRowsRead(w)).map((r) => `${r.name} [${r.badges.concat(r.buttons).join(', ')}]`);
            o.before = await names(win);
            for (const n of ['Beta test', 'Zulu', 'Aardvark']) { const s = await addTemplate(k, m, win, n, `${n} subject`, `${n} body`); o[`after ${n}`] = {save: s.calls, savedAt: s.savedAt, closedAt: s.closedAt, rows: await names(win)}; await k.snap(`td11-${slug(n)}`); }
            await m.closeWindow(win); ({window: win} = await m.openEmail('Discussion (Production)', {search: false})); o.reopened = await names(win); await k.snap('td11-reopened');
            await m.reload(); ({window: win} = await m.openEmail('Discussion (Production)', {search: false})); o.reloaded = await names(win); await k.snap('td11-reloaded'); return o;
        });
        await k.step('td11 offered', () => offered('Production', 'td11-messages'));
        await k.step('td11 chosen', async () => { // what a chosen added message fills in "Add discussion"
            await page.goto(app.url(`/index.php/${C.t}/dashboard/editorial?workflowSubmissionId=${S.Production.id}&workflowMenuKey=workflow_5`)); await page.locator('[id^="component-grid-queries-queriesgrid"]').first().waitFor({timeout: T}); await idle(page);
            await page.locator('[id^="component-grid-queries-queriesgrid"]').first().getByRole('link', {name: 'Add discussion', exact: true}).click(); const f = page.locator('[role="dialog"]').filter({has: page.locator('select[name="template"]')}).last(); await f.locator('select[name="template"]').waitFor({timeout: T}); await idle(page); await sleep(1500);
            await f.locator('select[name="template"]').selectOption({label: 'Beta test'}); await sleep(1500); await idle(page); await k.snap('td11-chosen');
            return {subject: await f.locator('input[name="subject"]').inputValue(), message: await page.evaluate(() => (window.tinymce.get() || []).filter((e) => e.getContainer() && e.getContainer().getClientRects().length).map((e) => e.getContent()))};
        });
        await k.step('installed further template edited', async () => { // its row afterwards (Rule 10: always "Remove")
            const n = isOPS ? 'Editor Assigned' : 'Assign Editor'; await m.goto(); const {window: win} = await m.openEmail('Discussion (Production)', {search: false}); await m.openTemplate(win, n); const filled = await readForm(page); await m.subjectBox().fill('K3 further edited'); const s = await pressSave(k, 'further-edited'); return {filled, calls: s.calls, rows: await m.templateRowsRead(win)};
        });
    });

    // ------------------------------------------------------------------ mast: td8, OMP1 (a preprint server has no such row)
    await part('mast', async (k) => {
        const {page} = k, C = await context('m', {mg: [['manager'], 'Mona', 'Manager']}); await k.as(C, 'mg'); const m = manage(k, C); k.F.context = C.t; await m.goto();
        await k.step('listed', async () => { const n = await m.rowNames(); return {listed: n.includes(MAST), last: n[n.length - 1], count: n.length}; });
        if (isOPS) return;
        await k.step('edit', async () => {
            const o = {}; await page.evaluate(() => { window.__k3.spin = []; }); const {kind} = await m.openEmail(MAST, {search: false}); o.kind = kind; o.spinnerMs = await page.evaluate(() => window.__k3.spin); o.form = await readForm(page); await k.snap('open');
            await m.subjectBox().fill(`K3 masthead ${C.t}`); o.save = await pressSave(k, 'saved');
            await m.openEmail(MAST, {search: false}); o.reopened = (await readForm(page)).boxes; await m.closeWindow(m.templateWindow());
            await m.reload(); await m.openEmail(MAST, {search: false}); o.reloaded = (await readForm(page)).boxes; await k.snap('reloaded'); return o;
        });
    });

    // ------------------------------------------------------------------ fresh: a journal made on "Create Journal"
    await part('fresh', async (k) => {
        const {page} = k, c = tag('u56vk3f'), C = {t: c, u: (x) => x}; k.F.context = c;
        await k.step('made on screen', async () => {
            await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K3 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(2500); await idle(page); return st;
        });
        await signIn(page, 'admin', {contextPath: c}); const m = manage(k, C);
        for (const n of [...DISCS, MANY, ...(isOPS ? [] : [MAST]), ONE]) await k.step(n, async () => {
            await m.goto(); const {kind, window: win} = await m.openEmail(n, {search: false}); await k.snap(slug(n));
            if (kind === 'one') return {kind, form: await readForm(page)};
            const o = {kind, rows: await m.templateRowsRead(win)}; await m.openAddTemplate(win); o.add = await readForm(page); await k.snap(`${slug(n)}-add`); return o;
        });
    });

    // ------------------------------------------------------------------ outside: td9
    await part('outside', async (k) => {
        const {page} = k, L = require(path.join(__dirname, '../../U03-stable-3_5_0/K2/lib.js'));
        const C = await context('o', {mg: [['manager'], 'Mona', 'Manager'], rj: [['reader'], 'Rory', 'Journal'], rs: [['reader'], 'Rosa', 'Site'], ro: [['reader'], 'Rolf', 'Other'], ej: [['reader'], 'Etta', 'Journal'], es: [['reader'], 'Esme', 'Site']});
        const D = await context('q', {mg: [['manager'], 'Milo', 'Manager']}); k.F.context = [C.t, D.t];
        // the site-level profile sends an account with one journal back to that journal: "es" is a member of two
        const D2 = tag('u56vk3u'); await app.api.createContext({tag: D2, ...sections, users: [{username: C.u('es'), roles: ['reader']}]});
        await k.as(C, 'mg'); const m = manage(k, C); const MARK = {pw: `K3 reworded reset ${C.t}`, em: `K3 reworded address ${C.t}`, va: `K3 reworded validate ${C.t}`};
        for (const [n, s] of [['Password Reset Confirm', MARK.pw], ...(isOPS ? [] : [['Change Email Address Invitation', MARK.em]]), ['Validate Email (Site)', MARK.va]]) await k.step(`reworded ${n}`, async () => {
            await m.goto(); await m.openEmail(n, {search: false}); const was = (await readForm(page)).boxes['subject-en']; await m.subjectBox().fill(s); const v = await pressSave(k); return {was, calls: v.calls, savedAt: v.savedAt};
        });
        await k.step('email change listed', async () => { await m.goto(); return (await m.rowNames()).includes('Change Email Address Invitation'); });
        const got = async (to, since) => { const x = await app.mail.find({to, since, timeoutMs: 40000}); const f = await app.mail.fullMessage(x.ID); return {subject: f.Subject, from: f.From, start: flat((f.Text || '').replace(/(confirm|hash|key)=[^\s)&]+/gi, '$1=…'), 260), count: await app.mail.count({to, since})}; };
        for (const [who, ctx, label] of [['rj', C.t, 'journal'], ['rs', 'index', 'site'], ['ro', D.t, 'another journal']]) await k.step(`reset asked on the ${label}'s Login page`, async () => {
            const b = await launch(app); try {
                const since = new Date(Date.now() - 1000); await b.page.goto(app.url(`/index.php/${ctx}/en/login`)); await idle(b.page);
                await b.page.locator('form#login a[href*="lostPassword"]').click(); await b.page.locator('form#lostPasswordForm input[name="email"]').fill(C.mail(who)); await b.page.locator('form#lostPasswordForm button[type="submit"]').click(); await idle(b.page);
                record(`outside-reset-${slug(label)}`, await screen(b.page)); return await got(C.mail(who), since);
            } finally { await b.close(); }
        });
        for (const [who, cp, label] of [['ej', C.t, 'journal'], ['es', null, 'site']]) await k.step(`email change asked on the ${label}'s profile page`, async () => {
            const b = await L.browserFor(app, label); try {
                const since = new Date(Date.now() - 1000); await signIn(b.page, C.u(who), {contextPath: C.t}); await idle(b.page);
                const r = await L.requestChange(app, b, cp, `${C.t}${who}new@mail.test`, {phone: '555', label: `outside-change-${label}`}); return {url: r.url, inTab: r.inTab, errors: r.errors, mail: await got(C.mail(who), since)};
            } finally { await b.close(); }
        });
        // "Validate Email (Site)": the site's Register page, and the journal's, on the server that validates addresses
        for (const [n, cp] of [['site', null], ['journal', C.t]]) await k.step(`registered on the ${n}'s Register page`, async () => {
            const {RegisterPage} = require(path.join(LINE, 'apps/ojs/playwright/pages/RegistrationPages.js')); const b = await launch(app); try {
                const origin = app.variant('validation'), u = tag(`u56vk3v${n[0]}`), since = new Date(Date.now() - 1000);
                if (cp) await k.step('support contact', async () => sql(app, `insert into ${app.contextTables.settings} (${app.contextTables.id}, locale, setting_name, setting_value) values (${C.id}, '', 'supportName', 'K3 Support'), (${C.id}, '', 'supportEmail', '${C.t}sup@mail.test')`));
                const r = new RegisterPage(b.page, cp, {origin: typeof origin === 'string' ? origin : origin.baseURL}); await r.goto(); await idle(b.page); await r.fillProfile(); await r.fillLogin({email: `${u}@mail.test`, username: u, password: `${u}${u}`.slice(0, 32)});
                // the site's page has a box per journal, none needed while no journal's role is ticked: one press each, no 30 s wait
                if (cp) for (const box of await b.page.locator('form#register input[name^="privacyConsent"]').all()) await box.check({timeout: 2000}).catch(() => {});
                await r.submitWithSpamCheck(); await sleep(6000); await idle(b.page); const s = await screen(b.page); record(`outside-register-${n}`, s); await shot(b.page, `outside-register-${n}`);
                return {landed: s.url, main: flat(s.text.main, 260), mail: await got(`${u}@mail.test`, since)};
            } finally { await b.close(); }
        });
    });

    // ------------------------------------------------------------------ search: td5, "Insert Content"
    await part('search', async (k) => {
        const {page} = k, C = await context('s', {mg: [['manager'], 'Mona', 'Manager']}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C); await m.goto();
        await m.openEmail(ONE, {search: false}); const win = await m.openInsertContent(); const box = win.locator('input[type="search"]'); await k.snap('open');
        const rows = () => win.locator('.insertContent__item__value').allInnerTexts();
        const sample = async (act) => {
            await page.evaluate(() => { const w = window; w.__s = []; w.__t = performance.now(); const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => x.querySelector('.insertContent')).pop(); let last = null; w.__i = setInterval(() => { const n = d.querySelectorAll('.insertContent__item').length, v = (d.querySelector('input[type=search]') || {}).value; const c = `${v}|${n}`; if (c !== last) { w.__s.push({ms: Math.round(performance.now() - w.__t), box: v, rows: n}); last = c; } }, 20); });
            await act(); await sleep(1300); return page.evaluate(() => { clearInterval(window.__i); return window.__s; });
        };
        k.F.total = (await rows()).length;
        await k.step('typed, no Enter', async () => ({seen: await sample(() => box.pressSequentially('author', {delay: 80})), rows: await rows()})); await k.snap('typed');
        await k.step('then Enter', async () => ({seen: await sample(() => box.press('Enter')), stillOpen: await win.isVisible(), rows: await rows()}));
        await k.step('emptied by key', async () => ({seen: await sample(async () => { await box.press('Control+A'); await box.press('Backspace'); }), n: (await rows()).length}));
        await k.step('typed again, then ×', async () => { await sample(() => box.pressSequentially('author', {delay: 80})); const x = win.getByRole('button', {name: /Clear search/}); return {seen: await sample(() => x.click()), n: (await rows()).length, box: await box.inputValue()}; });
        for (const p of ['{$recipientName}', 'recipientName', 'name of', 'zzzz', '(']) await k.step(`phrase ${p}`, async () => { const n = k.errors.length; await box.fill(''); await box.press('End'); await sleep(500); const seen = await sample(() => box.pressSequentially(p, {delay: 60})); await k.snap(`phrase-${slug(p) || 'bracket'}`); const o = {seen: seen.slice(-2), rows: await rows().catch(() => null), windows: await visibleWindows(page), dialogText: flat(await win.innerText().catch(() => null), 200), errors: k.errors.slice(n)}; return o; });
    });

    // ------------------------------------------------------------------ ways: Rule 15
    await part('ways', async (k) => {
        const {page} = k, C = await context('w', {mg: [['manager'], 'Mona', 'Manager']}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        const openForm = async (kind) => { const e = await m.openEmail(kind === 'many' ? MANY : ONE, {search: false}); if (kind === 'many') await m.openTemplate(e.window, MANY); return e.window; };
        const stored = async (kind) => { await m.goto(); await openForm(kind); const b = (await readForm(page)).boxes; await m.closeWindow(m.templateWindow()); return {subject: b['subject-en'], typedInBody: /typed/.test(b['body-control-en'])}; };
        const WAYS = {
            arrow: () => m.closeButton(m.templateWindow()).click(), escape: () => page.keyboard.press('Escape'), beside: () => page.mouse.click(20, 400),
            back: () => page.goBack().catch(() => {}), address: () => page.goto(app.url(`/index.php/${C.t}/management/settings/context`)), reload: () => page.reload(),
        };
        for (const kind of ['many', 'one']) for (const caret of ['box', 'body', 'out']) for (const how of Object.keys(WAYS)) {
            if (caret === 'out' && !['escape', 'arrow'].includes(how)) continue;
            await k.step(`${kind}, caret ${caret}, ${how}`, async () => {
                // arrived from the settings tab's own link, so that Back has somewhere to go
                await page.goto(app.url(`/index.php/${C.t}/management/settings/workflow#emails`)); await idle(page); await page.getByRole('tab', {name: 'Emails', exact: true}).click(); await page.locator('#emails').getByRole('link', {name: 'Add and edit templates', exact: true}).click(); await m.waitForList(); await idle(page);
                await openForm(kind); const n = k.dialogs.length;
                if (caret !== 'body') { await m.subjectBox().click(); await m.subjectBox().pressSequentially(' typed'); }
                if (caret === 'body') await m.typeBody(' typed', {keep: true});
                if (caret === 'out') await m.templateWindow().locator('h1, h2').first().click();
                await WAYS[how](); await sleep(1200); await idle(page);
                const o = {asked: k.dialogs.slice(n), at: page.url().replace(/^.*index\.php/, ''), windows: await visibleWindows(page)}; await k.snap(`${kind}-${caret}-${how}`, o);
                const f = await readForm(page); if (f.open && o.windows.includes('Edit Template')) { o.stillOpen = true; await m.closeWindow(m.templateWindow()); }
                if (kind === 'many' && (await m.mailableWindow(MANY).isVisible().catch(() => false))) { const w = m.mailableWindow(MANY); o.rows = await m.templateRowsRead(w); await m.openTemplate(w, MANY); const b = (await readForm(page)).boxes; o.sameRowNext = {subject: b['subject-en'], typedInBody: /typed/.test(b['body-control-en'])}; await m.closeWindow(m.templateWindow()); await m.closeWindow(w); await openForm(kind); const c = (await readForm(page)).boxes; o.afterEmailReopened = {subject: c['subject-en'], typedInBody: /typed/.test(c['body-control-en'])}; }
                else if (kind === 'one' && /manageEmails/.test(o.at) && how !== 'reload') { await openForm(kind); const b = (await readForm(page)).boxes; o.reopened = {subject: b['subject-en'], typedInBody: /typed/.test(b['body-control-en'])}; }
                o.stored = await stored(kind); return o;
            });
        }
        await k.step('add template typed, closed, pressed again', async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); await m.openAddTemplate(w); await m.nameBox().fill('typed'); await m.closeWindow(m.templateWindow()); const rows = await m.templateRowsRead(w); await m.openAddTemplate(w); return {rows, again: (await readForm(page)).boxes}; });
        await k.step('typed, closed, reopened, saved', async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); await m.openTemplate(w, MANY); await m.subjectBox().fill('K3 kept in the window'); await m.closeWindow(m.templateWindow()); await m.openTemplate(w, MANY); const shown = (await readForm(page)).boxes['subject-en']; const s = await pressSave(k); return {shown, calls: s.calls, stored: await stored('many')}; });
        await k.step('escape in insert content', async () => { await m.goto(); await openForm('many'); await m.openInsertContent(); await page.keyboard.press('Escape'); await sleep(1000); const one = await visibleWindows(page); await page.keyboard.press('Escape'); await sleep(1000); const two = await visibleWindows(page); await page.keyboard.press('Escape'); await sleep(1000); return {one, two, three: await visibleWindows(page)}; });
    });

    // ------------------------------------------------------------------ axes: Rule 13 and what "Save" does at its ends
    await part('axes', async (k) => {
        const {page} = k, C = await context('x', {mg: [['manager'], 'Mona', 'Manager']}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        const rowsNow = async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); return m.templateRowsRead(w); };
        const fresh = async (n, s, b) => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); await m.openAddTemplate(w); await m.nameBox().fill(n); await m.subjectBox().fill(s); await m.typeBody(b); return w; };
        await k.step('unchanged default saved', async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); const before = await m.templateRowsRead(w); await m.openTemplate(w, MANY); const s = await pressSave(k, 'unchanged-saved'); return {before, calls: s.calls, savedAt: s.savedAt, closedAt: s.closedAt, after: await m.templateRowsRead(w), reopened: await rowsNow()}; });
        for (const [l, v] of Object.entries({'spaces in Name': ['   ', 'K3 s', 'K3 b'], 'spaces in Subject': ['K3 spaces subject', '   ', 'K3 b'], 'spaces in Body': ['K3 spaces body', 'K3 s', '   '], 'subject of 600': ['K3 long subject', 'S'.repeat(600), 'K3 b'], 'name of 255': ['é'.repeat(255), 'K3 s', 'K3 b'], 'name of 256': ['é'.repeat(256), 'K3 s', 'K3 b']})) await k.step(l, async () => {
            await fresh(...v); const s = await pressSave(k, slug(l)); return {calls: s.calls, notices: s.notices, savedAt: s.savedAt, errors: s.form.errors, footer: s.form.footer, greyed: s.form.saveGreyed, rows: (await rowsNow()).map((r) => `${r.name.length > 40 ? `(${r.name.length} characters)` : `"${r.name}"`} ${r.buttons.join(', ')}`)};
        });
        await k.step('body of spaces, reopened', async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); await m.openTemplate(w, 'K3 spaces body'); await k.snap('spaces-reopened'); return (await readForm(page)).boxes; });
        await k.step('jump to next error', async () => {
            await page.setViewportSize({width: 1280, height: 420}); await fresh('', '', ''); const s = await pressSave(k); const o = {footer: s.form.footer, greyed: s.form.saveGreyed, notices: s.notices, calls: s.calls};
            const where = () => page.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => x.querySelector('.manageEmails__templateForm')).pop(); const y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null); const a = document.activeElement; return {name: y(d.querySelector('input[name="name-en"]')), subject: y(d.querySelector('input[name="subject-en"]')), body: y(d.querySelector('#editEmailTemplate-body-control-en_ifr')), focus: a ? `${a.tagName} ${a.name || a.id || (a.innerText || '').slice(0, 30)}` : null}; });
            await m.jumpToErrorButton().scrollIntoViewIfNeeded(); await sleep(400); o.before = await where(); await k.snap('jump-before'); await m.jumpToErrorButton().click(); await sleep(1300); o.first = await where(); await k.snap('jump-after');
            await m.typeBody('K3 b'); await sleep(400); o.bodyFilled = await readForm(page).then((f) => ({errors: f.errors, footer: f.footer, greyed: f.saveGreyed})); await m.jumpToErrorButton().scrollIntoViewIfNeeded(); await sleep(400); o.before2 = await where(); await m.jumpToErrorButton().click(); await sleep(1300); o.second = await where();
            await m.nameBox().fill('K3 n'); await sleep(300); o.nameFilled = await readForm(page).then((f) => ({errors: f.errors, footer: f.footer, greyed: f.saveGreyed})); await m.subjectBox().fill('K3 s'); await sleep(300); o.allFilled = await readForm(page).then((f) => ({errors: f.errors, footer: f.footer, greyed: f.saveGreyed}));
            await page.setViewportSize({width: 1280, height: 900}); return o;
        });
        await k.step('save pressed twice', async () => { await fresh('K3 twice', 'K3 s', 'K3 b'); const calls = []; const on = (r) => { if (/emailTemplates/.test(r.url()) && r.request().method() !== 'GET') calls.push(r.status()); }; page.on('response', on); await m.templateSaveButton().dblclick(); await sleep(3500); page.off('response', on); await k.snap('save-twice'); return {calls, windows: await visibleWindows(page), rows: (await rowsNow()).filter((r) => /twice/.test(r.name))}; });
        await k.step('one name twice', async () => { for (const s of ['first', 'second']) { await fresh('K3 same name', `K3 ${s}`, 'K3 b'); await pressSave(k); } return (await rowsNow()).filter((r) => /same name/.test(r.name)); });
        await k.step('buttons of the body', async () => {
            const o = {}; for (const b of ['Bold', 'Italic', 'Superscript', 'Subscript', 'Blockquote', 'Bullet list', 'Numbered list']) { await fresh('K3 n', 'K3 s', 'alpha beta'); await page.keyboard.press('Control+A'); await m.templateWindow().getByRole('button', {name: b, exact: true}).click(); await sleep(300); o[b] = (await readForm(page)).boxes['body-control-en']; }
            await fresh('K3 n', 'K3 s', 'alpha beta'); await page.keyboard.press('Control+A'); await m.templateWindow().getByRole('button', {name: 'Insert/edit link', exact: true}).click(); await sleep(800); o.link = flat(await page.locator('.tox-dialog').innerText().catch(() => null)); await k.snap('link-window'); if (o.link) { await page.locator('.tox-dialog input[type="url"]').first().fill('https://example.org/'); await page.locator('.tox-dialog').getByRole('button', {name: 'Save', exact: true}).click(); await sleep(500); o.linked = (await readForm(page)).boxes['body-control-en']; } return o;
        });
        await k.step('placeholder tag', async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); await m.openTemplate(w, MANY); await k.snap('tag'); return page.evaluate(() => { const e = window.tinymce.get('editEmailTemplate-body-control-en'), x = [...e.getBody().querySelectorAll('span')].slice(0, 3); return x.map((s) => { const c = e.getWin().getComputedStyle(s); return {text: s.textContent, shown: s.innerText, cls: s.className, transform: c.textTransform, back: c.backgroundColor, size: c.fontSize, family: c.fontFamily.slice(0, 40), data: s.getAttribute('data-symbolic')}; }); }); });
    });

    // ------------------------------------------------------------------ two: two form languages
    await part('two', async (k) => {
        const {page} = k, C = await context('l', {mg: [['manager'], 'Mona', 'Manager']}, {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        for (const [kind, name] of [['many', MANY], ['one', ONE]]) for (const f of ['subject', 'name', 'body']) await k.step(`${kind}: English ${f} emptied`, async () => { await m.goto(); const {window: w} = await m.openEmail(name, {search: false}); if (kind === 'many') await m.openTemplate(w, name); if (f === 'body') await m.clearBody(); else await m[`${f}Box`]().fill(''); const s = await pressSave(k, `${kind}-${f}`); return {calls: s.calls, errors: s.form.errors, footer: s.form.footer, greyed: s.form.saveGreyed}; });
        await k.step('new: French name of 256', async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); await m.openAddTemplate(w); await m.nameBox().fill('K3 n'); await m.subjectBox().fill('K3 s'); await m.typeBody('K3 b'); await m.languageButton('French').click(); await sleep(400); await m.nameBox('fr_CA').fill('F'.repeat(256)); const s = await pressSave(k, 'french-256'); return {calls: s.calls, errors: s.form.errors, footer: s.form.footer}; });
        await k.step('new: English only', async () => { await m.goto(); const {window: w} = await m.openEmail(MANY, {search: false}); const s = await addTemplate(k, m, w, 'K3 English alone', 'K3 s', 'K3 b'); return {calls: s.calls, rows: await m.templateRowsRead(w)}; });
    });

    // ------------------------------------------------------------------ levels
    await part('levels', async (k) => {
        const {page} = k, C = await context('v', {mg: [['manager'], 'Mona', 'Manager'], ...(isOPS ? {} : {ed: [['editor'], 'Eda', 'Editor'], pe: [['productionEditor'], 'Pat', 'Production']})}); k.F.context = C.t; const m = manage(k, C);
        for (const as of ['mg', ...(isOPS ? [] : ['ed', 'pe']), 'admin', 'admin, no role there']) {
            const who = as.split(',')[0]; if (as !== who) await k.step('admin holds no role there', async () => { sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${C.id})`); return sql(app, `select count(*) from user_user_groups x join user_groups g using (user_group_id) where g.context_id=${C.id} and x.user_id=(select user_id from users where username='admin')`); });
            await k.step(as, async () => {
                await signOut(page).catch(() => {}); await signIn(page, C.u(who), {contextPath: C.t}); await page.goto(m.url()); await idle(page); if (/authorizationDenied/.test(page.url())) { const s = await k.snap(`${slug(as)}-denied`); return {denied: flat(s.text.main, 300)}; }
                await m.waitForList(); const {window: w} = await m.openEmail(MANY, {search: false}); const o = {rows: await m.templateRowsRead(w)}; await k.snap(`${slug(as)}-window`);
                await m.openTemplate(w, o.rows[0].name); o.form = await readForm(page); await k.snap(`${slug(as)}-form`); await m.nameBox().fill(`K3 by ${as}`); const s = await pressSave(k); o.edit = {calls: s.calls, savedAt: s.savedAt};
                const a = await addTemplate(k, m, w, `K3 added by ${as}`, 'K3 s', 'K3 b'); o.add = {calls: a.calls, savedAt: a.savedAt}; o.after = await m.templateRowsRead(w); await m.goto(); const {window: x} = await m.openEmail(MANY, {search: false}); o.reopened = (await m.templateRowsRead(x)).map((r) => `${r.name} [${r.badges.concat(r.buttons).join(', ')}]`);
                await m.goto(); const e = await m.openEmail(ONE, {search: false}); o.one = e.kind; o.oneForm = await readForm(page); return o;
            });
        }
    });

    // ------------------------------------------------------------------ review and decide: where an added template is offered
    const KEYS = {'Submission Accepted': 'EDITOR_DECISION_ACCEPT', 'Reinstate Submission Declined Without Review': 'EDITOR_DECISION_REVERT_INITIAL_DECLINE', 'Submission Declined (Pre-Review)': 'EDITOR_DECISION_INITIAL_DECLINE', ...(isOPS ? {} : {'New Review Round Initiated': 'EDITOR_DECISION_NEW_ROUND', 'Notify Reviewers of Decision': 'EDITOR_DECISION_NOTIFY_REVIEWERS', 'Recommendation Made': 'EDITOR_RECOMMENDATION', 'Reinstate Declined Submission': 'EDITOR_DECISION_REVERT_DECLINE', 'Resend Review Request to Reviewer': 'REVIEW_RESEND_REQUEST', 'Resubmit for Review': 'EDITOR_DECISION_RESUBMIT', 'Review Confirm': 'REVIEW_CONFIRM', 'Review Reminder': 'REVIEW_REMIND', 'Review Request': 'REVIEW_REQUEST', 'Review Request Subsequent': 'REVIEW_REQUEST_SUBSEQUENT', 'Review Round Cancelled': 'EDITOR_DECISION_CANCEL_REVIEW_ROUND', 'Reviewer Reinstate': 'REVIEW_REINSTATE', 'Reviewer Unassign': 'REVIEW_CANCEL', 'Revisions Requested': 'EDITOR_DECISION_REVISIONS', 'Sent to Production': 'EDITOR_DECISION_SEND_TO_PRODUCTION', 'Sent to Review': 'EDITOR_DECISION_SEND_TO_EXTERNAL', 'Submission Accepted (Without Review)': 'EDITOR_DECISION_SKIP_REVIEW', 'Submission Declined': 'EDITOR_DECISION_DECLINE', 'Submission Saved for Later': 'SUBMISSION_SAVED_FOR_LATER', 'Submission Sent Back from Copyediting': 'EDITOR_DECISION_BACK_FROM_COPYEDITING', 'Submission Sent Back to Copyediting': 'EDITOR_DECISION_BACK_FROM_PRODUCTION'}), ...(isOMP ? {'Sent to Internal Review': 'EDITOR_DECISION_SEND_TO_INTERNAL'} : {})};
    const added = {emailTemplates: Object.entries(KEYS).map(([n, alternateTo]) => ({alternateTo, name: `K3x ${n}`, subject: `K3x subject ${n}`, body: `K3x body ${n}`}))};
    const PEOPLE = {mg: [['manager'], 'Mona', 'Manager'], au: [['author'], 'Ada', 'Author'], se: [['sectionEditor'], 'Sam', 'Section'], ...(isOPS ? {} : {sr: [['sectionEditor'], 'Rec', 'Recommender'], r1: [['externalReviewer'], 'Rae', 'Invited'], r2: [['externalReviewer'], 'Rob', 'Accepted'], r3: [['externalReviewer'], 'Ria', 'Declined'], r4: [['externalReviewer'], 'Ron', 'Overdue'], r5: [['externalReviewer'], 'Rex', 'Asked'], r6: [['externalReviewer'], 'Roy', 'Later'], r7: [['externalReviewer'], 'Rhea', 'Finished']})};
    const maker = (C) => async (n, more = {}) => { const r = await app.api.createSubmission({tag: `${C.t}${n}`, context: C.t, submitter: C.u('au'), title: `K3 ${n} ${C.t}`, participants: [{username: C.u('se'), role: 'sectionEditor'}], ...more}); return {id: r.submissionId, rounds: r.reviewRounds || []}; };

    if (!isOPS) await part('review', async (k) => {
        const {page} = k, C = await context('r', PEOPLE, added), mk = maker(C), P = require(path.join(LINE, 'apps', 'ojs', 'playwright/pages/ReviewStagePages.js')); k.F.context = C.t; const m = manage(k, C);
        const rv = (u, status) => ({username: C.u(u), status});
        const A = await mk('ra', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [rv('r1', 'invited'), rv('r2', 'accepted'), rv('r3', 'declined'), rv('r4', 'invited')]}]});
        const B = await mk('rb', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [rv('r7', 'completed')]}, {reviewers: []}]}), W = await mk('rc', {submitted: false});
        sql(app, `update review_assignments set date_assigned=now()-interval '40 day', date_notified=now()-interval '40 day', date_response_due=now()-interval '20 day', date_due=now()-interval '10 day' where submission_id=${A.id} and reviewer_id=(select user_id from users where username='${C.u('r4')}')`);
        await k.as(C, 'mg');
        await k.step('"Review Request" reworded', async () => { await m.goto(); const {window: w} = await m.openEmail('Review Request', {search: false}); await k.snap('email-window'); await m.openTemplate(w, 'Review Request'); await m.subjectBox().fill(`K3 request reworded ${C.t}`); await m.typeBody('K3 reworded letter.'); return (await pressSave(k)).calls; });
        const wf = async (S, i = 0) => { await page.goto(app.url(`/index.php/${C.t}/dashboard/editorial?workflowSubmissionId=${S.id}&workflowMenuKey=workflow_3_${(S.rounds.filter((r) => r.stageId === 3)[i] || {}).id}`)); await page.locator('[data-cy="reviewer-manager"]').first().waitFor({timeout: T}); await idle(page); await sleep(900); };
        const row = (n) => page.locator('[data-cy="reviewer-manager"]').first().locator('tbody tr').filter({hasText: n}).first();
        const press = async (n, item) => { const b = row(n).getByRole('button', {name: item, exact: true}); if (await b.count()) return b.click(); await row(n).getByRole('button', {name: /More Actions/}).click(); await page.getByRole('menuitem').first().waitFor({timeout: 10000}); const it = page.getByRole('menuitem', {name: item, exact: true}); if (!(await it.count())) throw new Error(`no "${item}" among ${(await page.getByRole('menuitem').allInnerTexts()).join(', ')}`); return it.click(); };
        const readWin = async (label) => { const f = page.locator('[role="dialog"]:visible').last().locator('form:visible').first(); await f.waitFor({timeout: T}); await idle(page); await sleep(1500); await idle(page); const o = await page.locator('[role="dialog"]:visible').last().evaluate((d) => ({title: ((d.querySelector('h1, h2') || {}).innerText || '').trim(), form: [...d.querySelectorAll('form')].map((x) => x.id), lists: [...d.querySelectorAll('select')].filter((s) => s.getClientRects().length).map((s) => ({name: s.name, options: [...s.options].map((x) => x.text.trim())})), offersAdded: /K3x/.test(d.innerText + [...d.querySelectorAll('option')].map((x) => x.text).join(' ')), message: (window.tinymce ? window.tinymce.get() : []).filter((e) => d.contains(e.getContainer()) && e.getContainer().getClientRects().length).map((e) => e.getContent({format: 'text'}).replace(/\s+/g, ' ').slice(0, 160))})); await k.snap(label, o); return o; };
        await k.step('window "Unassign Reviewer"', async () => { await wf(A); await press('Rae Invited', 'Unassign Reviewer'); return readWin('unassign'); });
        await k.step('window "Resend Review Request"', async () => { await wf(A); await press('Ria Declined', 'Resend Review Request'); return readWin('resend'); });
        await k.step('window "Send Reminder"', async () => { await wf(A); await press('Ron Overdue', 'Send Reminder'); return readWin('remind'); });
        await k.step('window "Reinstate Reviewer"', async () => { await wf(A); await press('Rob Accepted', 'Cancel Reviewer'); const o = {cancel: await readWin('cancel')}; const f = page.locator('form#unassignReviewerForm'); await f.locator('input[name="skipEmail"]').check().catch(() => {}); await f.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}); await wf(A); await press('Rob Accepted', 'Reinstate Reviewer'); o.reinstate = await readWin('reinstate'); return o; });
        const letter = (modal) => modal.locator('select[name="template"]');
        await k.step('window "Add Reviewer", first round', async () => {
            await wf(A); const modal = await P.openAddReviewerModal(page); await P.selectReviewer(page, modal, 'Rex Asked'); await sleep(800); const o = {opens: await readWin('add-reviewer')}; const added = o.opens.lists.find((l) => l.name === 'template');
            if (added) { await letter(modal).selectOption({label: 'K3x Review Request'}); await sleep(1500); await idle(page); o.chosen = await readWin('add-reviewer-chosen'); await letter(modal).selectOption({label: added.options.find((x) => !/K3x/.test(x) && !/Subsequent/.test(x))}); await sleep(1500); await idle(page); o.back = await readWin('add-reviewer-default'); }
            const since = new Date(Date.now() - 1000); await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click(); await modal.waitFor({state: 'detached', timeout: T}).catch(() => {}); const x = await app.mail.find({to: C.mail('r5'), since, timeoutMs: 40000}); const f = await app.mail.fullMessage(x.ID); o.mail = {subject: f.Subject, text: flat(f.Text, 200)}; return o;
        });
        await k.step('the added template picked and sent', async () => {
            await wf(A); const modal = await P.openAddReviewerModal(page); await P.selectReviewer(page, modal, 'Roy Later'); await sleep(800); await letter(modal).selectOption({label: 'K3x Review Request'}); await sleep(1800); await idle(page); const since = new Date(Date.now() - 1000); await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click(); await modal.waitFor({state: 'detached', timeout: T}).catch(() => {}); const x = await app.mail.find({to: C.mail('r6'), since, timeoutMs: 40000}); const f = await app.mail.fullMessage(x.ID); return {subject: f.Subject, text: flat(f.Text, 200)};
        });
        await k.step('window "Add Reviewer", second round', async () => { await wf(B, 1); const modal = await P.openAddReviewerModal(page); await k.snap('second-round-list'); const item = modal.locator('.listPanel--selectReviewer .listPanel__item').filter({hasText: 'Rhea Finished'}); const verb = (await item.getByRole('button').allInnerTexts()).map((x) => flat(x)); await P.selectReviewer(page, modal, 'Rhea Finished', {action: verb.some((v) => /Reassign/.test(v)) ? 'Reassign' : 'Select', search: false}); await sleep(1200); return {verb, opens: await readWin('add-reviewer-second-round')}; });
        await k.step('"Review Confirm" is sent by the reviewer\'s answer', async () => {
            const b = await launch(app); try { await signIn(b.page, C.u('r1'), {contextPath: C.t}); await b.page.goto(app.url(`/index.php/${C.t}/reviewer/submission/${A.id}`)); await idle(b.page); const accept = b.page.getByRole('button', {name: /Accept Review, Continue to Step #2/}); await accept.waitFor({timeout: T}); for (const c of await b.page.locator('form input[type="checkbox"]:visible').all()) await c.check().catch(() => {});
                const s = await screen(b.page); record('review-reviewer-step1', s); await shot(b.page, 'review-reviewer-step1'); const since = new Date(Date.now() - 1000); await accept.click(); await sleep(2500); await idle(b.page); record('review-reviewer-step2', await screen(b.page)); const x = await app.mail.find({to: C.mail('se'), since, timeoutMs: 40000}).catch((e) => ({error: flat(e.message)})); if (x.error) return {offersATemplate: /K3x/.test(s.text.main), mail: x}; const f = await app.mail.fullMessage(x.ID); return {offersATemplate: /K3x/.test(s.text.main), mail: {to: 'the assigned editor', subject: f.Subject, text: flat(f.Text, 200)}}; } finally { await b.close(); }
        });
        await k.step('"Submission Saved for Later" is sent by the button', async () => {
            const b = await launch(app); try { await signIn(b.page, C.u('au'), {contextPath: C.t}); await b.page.goto(app.url(`/index.php/${C.t}/submission?id=${W.id}`)); await idle(b.page); await sleep(1500); const btn = b.page.getByRole('button', {name: 'Save for Later', exact: true}).first(); await btn.waitFor({timeout: T}); const s = await screen(b.page); record('review-wizard', s); const since = new Date(Date.now() - 1000); await btn.click(); await sleep(2500); await idle(b.page); const z = await screen(b.page); record('review-saved-for-later', z); await shot(b.page, 'review-saved-for-later'); const x = await app.mail.find({to: C.mail('au'), since, timeoutMs: 40000}); const f = await app.mail.fullMessage(x.ID); return {offersATemplate: /K3x/.test(s.text.main + z.text.main), landed: flat(z.text.main, 200), mail: {subject: f.Subject, text: flat(f.Text, 200)}}; } finally { await b.close(); }
        });
    });

    await part('decide', async (k) => {
        const {page} = k, C = await context('e', PEOPLE, added), mk = maker(C); k.F.context = C.t; const {tools} = require(path.join(__dirname, '../../U34-stable-3_5_0/K1/lib.js')); const X = tools(app, page, C.t);
        const EXT = ['sendExternalReview'], done = [{reviewers: [{username: C.u('r7'), status: 'completed'}]}];
        const rec = [{username: C.u('se'), role: 'sectionEditor'}, {username: C.u('sr'), role: 'sectionEditor', recommendOnly: true}];
        const plan = isOPS ? [['mg', 'posted', {}, 'Decline Submission'], ['mg', 'declined', {decisions: ['decline']}, 'Revert Decline'], ['se', 'moderator', {}, 'Decline Submission']]
            : [...(isOMP ? [['mg', 'toext', {}, 'Send to External Review'], ['mg', 'toint', {}, 'Send to Internal Review']] : [['mg', 'toext', {}, 'Send for Review']]), ['mg', 'skip', {}, 'Accept and Skip Review'], ['mg', 'idecl', {}, 'Decline Submission'], ['mg', 'irev', {decisions: ['initialDecline']}, 'Revert Decline'],
                ['mg', 'acc', {decisions: EXT, reviewRounds: done}, 'Accept Submission'], ['mg', 'revi', {decisions: EXT, reviewRounds: done}, 'Request Revisions', 0], ['mg', 'resub', {decisions: EXT, reviewRounds: done}, 'Request Revisions', 1], ['mg', 'round', {decisions: EXT, reviewRounds: done}, 'Create New Review Round'], ['mg', 'decl', {decisions: EXT, reviewRounds: done}, 'Decline Submission'], ['mg', 'canc', {decisions: EXT}, 'Cancel Review Round'], ['mg', 'rdecl', {decisions: [...EXT, 'decline'], reviewRounds: done}, 'Revert Decline'],
                ['mg', 'prod', {decisions: [...EXT, 'accept']}, 'Send To Production'], ['mg', 'ccopy', {decisions: [...EXT, 'accept']}, 'Cancel Copyediting'], ['mg', 'bcopy', {decisions: [...EXT, 'accept', 'sendToProduction']}, 'Back To Copyediting'], ['sr', 'recom', {decisions: EXT, reviewRounds: done, participants: rec}, 'Recommend Accept']];
        let who = null;
        for (const [u, n, more, button, choice] of plan) await k.step(`${n}: ${button}${choice === undefined ? '' : ` (choice ${choice + 1})`}`, async () => {
            const s = await mk(n, more); if (who !== u) { await X.as(C.u(u)); who = u; } await X.open(s.id, `decide-${n}-workflow`, isOPS ? 'workflow_5' : null); const p = await X.press(button, `decide-${n}`, choice); if (p.absent) return p;
            return (await X.walk(`decide-${n}`)).map((w) => ({page: w.panel && w.panel.heading, h1: w.h1, templates: w.templates}));
        });
    });
    // ------------------------------------------------------------------ titles: A4 on every email; french: OPS1 in the second language
    await part('titles', async (k) => {
        const {page} = k, C = await context('i', {mg: [['manager'], 'Mona', 'Manager']}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C); await m.goto(); const names = await m.rowNames(); k.F.listed = names.length; k.F.several = []; k.F.one = [];
        for (const n of names) await k.step(n, async () => { await m.goto(); const {kind, window: w} = await m.openEmail(n, {search: false}); if (kind === 'one') { k.F.one.push(n); return undefined; } k.F.several.push(n); await m.openAddTemplate(w); const f = await readForm(page); return {windows: await visibleWindows(page), title: f.title, boxes: f.boxes}; });
    });
    if (isOPS) await part('french', async (k) => {
        const {page} = k, C = await context('g', {mg: [['manager'], 'Mona', 'Manager']}, {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}}); k.F.context = C.t; await k.as(C, 'mg');
        const read = async (scope) => { await scope.locator('button').filter({hasText: /Insert Content|contenu/i}).first().click(); const li = page.locator('li.insertContent__item'); await li.first().waitFor({timeout: T}); await sleep(400); return li.evaluateAll((els) => els.map((e) => ({value: e.querySelector('.insertContent__item__value').innerText.trim(), description: (e.querySelector('.insertContent__item__description') || {}).innerText})).filter((x) => /contextAcronym|contextName/.test(x.value))); };
        await k.step('the "Signature"', async () => { await page.goto(app.url(`/index.php/${C.t}/fr_CA/management/settings/workflow#emails`)); await idle(page); await sleep(2500); const rows = await read(page.locator('#emails')); await k.snap('signature'); return {lang: await page.evaluate(() => document.documentElement.lang), rows}; });
        await k.step('"Edit Template"', async () => { await page.goto(app.url(`/index.php/${C.t}/fr_CA/management/settings/manageEmails`)); await idle(page); await page.locator('.listPanel__item, li').filter({hasText: /^\s*Confirmation de soumission\s*Ce courriel/}).getByRole('button').first().click(); await page.locator('form.manageEmails__templateForm, .manageEmails__templateForm').last().waitFor({timeout: T}); await sleep(2500); const rows = await read(page.locator('.manageEmails__templateForm').last()); await k.snap('template'); return {rows}; });
    });
    note(`${app.name}: "Edit Template" is form.manageEmails__templateForm inside the last [role=dialog]; its two one-line boxes are input[name="name-en"], input[name="subject-en"], its body TinyMCE editEmailTemplate-body-control-en; the full-screen spinner is .fixed.inset-0.bg-opacity-75 and stands only while the GET runs (watch it with a MutationObserver).`);
});
