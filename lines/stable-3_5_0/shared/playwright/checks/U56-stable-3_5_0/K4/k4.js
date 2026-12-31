// U56 "Emails management" on stable-3_5_0, claim check chunk K4: undoing one template, several languages, what other
// features do with the templates (Rules 16 to 18 and 20; Settings bullet 9; Cross-feature interactions; register A5, A6,
// A9, A10, A12, OMP3), on OJS, OMP and OPS. Entry script of the chunk.
// Beside it: carried.js (the phases taken over from main; its own header has its run line) and
// cli-editorial-reminder.php (queues the "Editorial Reminder" of one context; part `press` calls it). It requires the
// version's page objects; none of them runs anything when required.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U56-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=disc,ways \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U56-stable-3_5_0/K4/k4.js
// PART (comma separated; default all, in this order). Every part seeds its own scratch context, so any part runs alone.
//   disc     td10, A5: a discussion email's installed further template: "Remove" read and cancelled, edited, removed;
//            the messages of "Add discussion", "Assign" and "Notify" before and after; its default's "Reset"; "Reset All"
//   ways     the two confirmations: Escape, a press beside, "Cancel", confirmed by a double press, confirmed in a second
//            tab when the first has done it already; both read with the screens in French
//   silent   the server refuses: "Reset" done already in another tab, and signed out in another tab before "Reset",
//            "Remove", "Reset All" and a row's "Edit": what shows 1, 5 and 12 seconds on, then Escape, then a press beside
//   empty    td13, A9: each French field emptied on a default, a further template, a one-template email and an added one
//   uionly   td14: French under "UI" alone: "Edit Template", then "Add discussion", a decision page and an author's
//            confirmation in French after the English text was rewritten; then "Forms" ticked on Settings › Website (bullet 9)
//   prim     French the first language, English the second: the window's button, the refusals
//   three    three form languages, on a server of the script's own where German is installed
//   press    td15, OMP3 (OJS the control, OPS lists no such email): a press made on "Create Press" with French; the
//            reminder as installed and with "{$journalName}" typed, to an editor whose working language is French
//   ack      A10, A12: an author submits with the screens in French; the French list; the French text corrected by a manager
//   revue    (OMP OPS) A10: every email's templates read in French on a press and a server: which speak of "la revue"
//   levels   "Reset", "Remove" and the language button for every manager-level role and the Site Administrator
//   seeded   the seeded context's "Forms" column, read only
// No assertions: every screen is <part>-<label>-<run>-<app>.json (and .png), a part's reads <part>-facts-<run>-<app>.json;
// a step that throws leaves a FAILED line and an entry in the part's `failed`, and the process still ends with 0.
const path = require('path');
const {execFileSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql, note, switchLanguage, drainJobs, ownServer} = require('../../../probe');
const LINE = path.join(__dirname, '../../../../..');
const pages = (f) => require(path.join(LINE, 'shared/playwright/pages', f));

const ALL = ['disc', 'ways', 'silent', 'empty', 'uionly', 'prim', 'three', 'press', 'ack', 'revue', 'levels', 'seeded'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 45000;
const log = (...a) => console.log(...a);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 400));
const bare = (h) => flat(String(h || '').replace(/<[^>]+>/g, ' '), 4000);
/** Boxes compared by their text: a body editor just filled can still count as hidden. */
const plain = (b) => JSON.stringify(b).replace(/\(hidden\) /g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const FR = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const {ManageEmailsPage} = pages('EmailsPages.js');
    const MANY = isOPS ? 'Submission Accepted' : 'Review Request';
    const DEC = isOPS ? 'Submission Declined' : 'Submission Declined (Pre-Review)';
    const ONE = isOPS ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation';
    const sections = isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}]} : {};

    async function context(letter, people, extra = {}) {
        const t = tag(`u56vk4${letter}`);
        const users = Object.entries(people).map(([k, [roles, givenName, familyName]]) => ({username: `${t}${k}`, roles, givenName, familyName, email: `${t}${k}@mail.test`}));
        const {context: ctx, ...rest} = extra;
        const r = await app.api.createContext({tag: t, context: {name: `K4 ${letter} ${t}`, acronym: 'KFO', contactName: 'Cora Contact', contactEmail: `${t}ct@mail.test`, ...(ctx || {})}, ...sections, ...rest, users});
        return {t, id: r.contextId, name: `K4 ${letter} ${t}`, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), mail: (k) => `${t}${k}@mail.test`, n: (k) => people[k].slice(1).join(' ')};
    }

    /** One part: a browser, its facts, a step that keeps going, a snapshot, a sign-in. */
    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const F = {part: name, failed: {}};
        const {page, context: bctx, close} = await launch(app);
        const dialogs = [], errors = [];
        const watch = (p) => {
            p.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
            p.on('pageerror', (e) => errors.push(`uncaught ${flat(e.message, 200)}`));
            p.on('response', (r) => { if (r.status() >= 500) errors.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
        };
        watch(page);
        const k = {page, bctx, F, dialogs, errors, watch,
            step: async (label, f) => { try { const v = await f(); if (v !== undefined) F[label] = v; log(`[${app.name} ${name} ${label}]`, flat(JSON.stringify(v), 1100)); return v; } catch (e) { log(`[${app.name} ${name} ${label} FAILED]`, flat(e.stack || e, 600)); F.failed[label] = String(e.stack || e).slice(0, 1200); await k.snap(`FAILED-${slug(label)}`).catch(() => {}); return null; } finally { record(`${name}-facts`, F); } },
            snap: async (label, extra, p = page) => { const s = await screen(p).catch((e) => ({url: p.url(), error: flat(e.message)})); record(`${name}-${label}`, {...s, ...(extra ? {read: extra} : {})}); await shot(p, `${name}-${label}`).catch(() => {}); return s; },
            as: async (C, who) => { await signIn(page, C.u(who), {contextPath: C.t}); await idle(page); }};
        log(`== ${app.name} ${name}`);
        try { await fn(k); } catch (e) { log(`[${app.name} ${name} FAILED]`, flat(e.stack || e, 600)); F.failed.part = String(e.stack || e).slice(0, 1200); await k.snap('FAILED-part').catch(() => {}); } finally { F.dialogs = dialogs; F.errors = errors; record(`${name}-facts`, F); await close(); }
    }

    // ------------------------------------------------------------------ reads and presses
    const manage = (k, C, page = k.page) => new ManageEmailsPage(page, C.t);
    const rowsOf = async (m, w) => (await m.templateRowsRead(w)).map((r) => `${r.name} [${r.badges.concat(r.buttons).join(', ')}]`);
    const url = (C, p, lang = 'en') => app.url(`/index.php/${C.t}/${lang}${p}`);
    /** "Manage Emails" in a language: the rows' buttons are read in that language. */
    const gotoManage = async (page, m, C, lang) => { await page.goto(url(C, '/management/settings/manageEmails', lang)); await m.waitForList(); await idle(page); };
    /** "Edit Template" as shown: boxes per language, counts, labels, messages, the buttons of its head. */
    const readForm = (page) => page.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => x.querySelector('.manageEmails__templateForm')).pop();
        if (!d) return {open: false};
        const boxes = Object.fromEntries([...d.querySelectorAll('input')].filter((i) => /^(name|subject)/.test(i.name)).map((i) => [i.name, vis(i) ? i.value : `(hidden) ${i.value}`]));
        for (const e of (window.tinymce ? window.tinymce.get() || [] : [])) if (/editEmailTemplate-body/.test(e.id) && d.contains(e.getContainer())) boxes[e.id.replace('editEmailTemplate-', '').replace('-control', '')] = `${vis(e.getContainer()) ? '' : '(hidden) '}${e.getContent()}`;
        const loc = d.querySelector('.pkpFormLocales');
        return {open: true, title: t(d.querySelector('h1, h2')), boxes, languages: loc ? {text: t(loc), buttons: [...loc.querySelectorAll('button')].map((b) => ({text: t(b), pressed: b.getAttribute('aria-pressed'), looks: b.className}))} : null,
            counts: (d.innerText.match(/\d+\/\d+ [^\n]*/g) || []), labels: [...d.querySelectorAll('label, .pkpFormFieldLabel')].filter(vis).map(t).filter(Boolean),
            errors: [...d.querySelectorAll('.pkpFieldError')].filter(vis).map((e) => ({field: t((e.closest('.pkpFormField') || e).querySelector('.pkpFormFieldLabel')), message: t(e)})), footer: t(d.querySelector('.pkpFormErrors')),
            buttons: [...d.querySelectorAll('button')].filter((b) => vis(b) && !b.closest('.tox') ).map((b) => t(b) || b.getAttribute('aria-label')).filter(Boolean)};
    });
    /** Press "Save" and say what the server answered and whether the window went. */
    async function pressSave(k, m, label, page = k.page) {
        const calls = []; const on = async (r) => { if (/\/api\/v1\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET') calls.push({status: r.status(), body: r.status() === 200 ? undefined : flat(await r.text().catch(() => ''), 400)}); };
        page.on('response', on); await page.getByRole('dialog').filter({has: page.locator('.manageEmails__templateForm')}).last().locator('.pkpFormPage__buttons button, .pkpFormPage__footer button').last().click();
        const gone = await page.locator('.manageEmails__templateForm').last().waitFor({state: 'hidden', timeout: 6000}).then(() => true).catch(() => false);
        await sleep(700); await idle(page); page.off('response', on); if (label) await k.snap(label, null, page);
        return {calls, closed: gone, ...(gone ? {} : {form: await readForm(page)})};
    }
    const showFrench = async (m, label = 'French', loc_ = 'fr_CA') => { if (!(await m.subjectBox(loc_).isVisible().catch(() => false))) { await m.languageButton(label).click(); await sleep(600); } };
    const confirmRead = async (k, title, label) => {
        const w = k.page.getByRole('dialog', {name: title, exact: true}).last(); await w.waitFor({timeout: 15000}); await sleep(400);
        const v = await w.evaluate((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim(), buttons: [...d.querySelectorAll('button')].map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')} ${getComputedStyle(b).color}`)})); if (label) await k.snap(label, v); return v;
    };
    const QUERIES = '[id^="component-grid-queries-queriesgrid"]';
    const wfUrl = (C, id, key, lang = 'en') => url(C, `/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=${key}`, lang);
    /** "Add discussion" on the stage the address opens: its predefined messages, one chosen when named. */
    async function addDiscussion(k, addr, {choose = null, label} = {}) {
        const {page} = k; await page.goto('about:blank'); await page.goto(addr); const grid = page.locator(QUERIES).first(); await grid.waitFor({timeout: T}); await idle(page); await sleep(600);
        const link = grid.locator('a[id*="addQuery"], a[id*="-addQuery-"]').first(); await ((await link.count()) ? link : grid.getByRole('link', {name: 'Add discussion', exact: true})).click();
        const f = page.locator('[role="dialog"]').filter({has: page.locator('select[name="template"]')}).last(); const sel = f.locator('select[name="template"]'); await sel.waitFor({timeout: T}); await idle(page); await sleep(1800);
        const o = {window: flat(await f.locator('h1, h2').first().innerText().catch(() => null)), options: await sel.locator('option').evaluateAll((e) => e.map((x) => x.text.trim()))};
        if (choose !== null) {
            const want = typeof choose === 'string' ? choose : o.options.filter(Boolean)[choose]; await sel.selectOption({label: want}); await sleep(1800); await idle(page); o.chosen = want; o.subject = await f.locator('input[name="subject"]').inputValue().catch(() => null);
            o.message = await page.evaluate(() => (window.tinymce.get() || []).filter((e) => e.getContainer() && e.getContainer().getClientRects().length).map((e) => e.getContent({format: 'text'}).replace(/\s+/g, ' ').trim().slice(0, 500)));
        }
        await k.snap(label, o); return o;
    }
    /** A decision's first letter page: subject, letter, the templates offered, the languages offered. */
    async function decision(k, addr, buttonIndex, label) {
        const {page} = k; await page.goto('about:blank'); await page.goto(addr); const box = page.locator('[data-cy="workflow-action-items"]').first(); await box.waitFor({timeout: T}); await idle(page); await sleep(800);
        const names = await box.getByRole('button').allInnerTexts(); await (typeof buttonIndex === 'string' ? box.getByRole('button', {name: buttonIndex, exact: true}) : box.getByRole('button').nth(buttonIndex)).click();
        await page.waitForURL(/decision\/record/, {timeout: T}); await idle(page); await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await page.waitForFunction(() => { const i = [...document.querySelectorAll('.composer input')].find((x) => /subject/i.test(x.name || x.id)); return i && i.value; }, null, {timeout: 20000}).catch(() => {}); await sleep(800);
        const o = {pressed: names[typeof buttonIndex === 'string' ? names.indexOf(buttonIndex) : buttonIndex], names, ...(await page.evaluate(() => { const vis = (e) => e.getClientRects().length > 0; const i = [...document.querySelectorAll('.composer input')].filter(vis).find((x) => /subject/i.test(x.name || x.id)); const e = (window.tinymce.get() || []).find((x) => x.getContainer() && vis(x.getContainer())); const l = document.querySelector('.composer__locales'); return {h1: (document.querySelector('main h1') || {}).innerText, subject: i ? i.value : null, letter: e ? e.getContent({format: 'text'}).replace(/\s+/g, ' ').trim().slice(0, 400) : null, templates: [...document.querySelectorAll('.composer__template__name')].filter(vis).map((x) => x.innerText.trim()), languages: l ? l.innerText.replace(/\s+/g, ' ').trim() : null}; }))};
        await k.snap(label, o); return o;
    }
    const got = async (to, since) => { const x = await app.mail.find({to, since, timeoutMs: 40000}); const f = await app.mail.fullMessage(x.ID); return {subject: f.Subject, text: flat(f.Text, 1800), html: String(f.HTML || '').replace(/\s+/g, ' ').slice(0, 2400), count: await app.mail.count({to, since})}; };
    const draft = async (C, n) => { const r = await app.api.createSubmission({tag: `${C.t}${n}`, context: C.t, submitter: C.u('au'), title: `K4 ${n} ${C.t}`, submitted: false, ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})}); return r.submissionId; };
    /** The wizard from its first step to the end, in the language of the address, by the buttons' places. */
    async function submitDraft(k, C, id, lang, label) {
        const b = await launch(app); k.watch(b.page); const p = b.page; try {
            await signIn(p, C.u('au'), {contextPath: C.t}); await p.goto(url(C, `/submission?id=${id}`, lang)); await p.locator('.pkpSteps').waitFor({timeout: T}); await idle(p); await sleep(1000);
            const steps = [], last = () => p.locator('.submissionWizard__footer button').last();
            for (let i = 0; i < 8; i++) {
                steps.push(flat(await p.locator('.pkpSteps__step__label--current').innerText().catch(() => null)));
                if (await p.locator('.submissionWizard__reviewPanel').first().isVisible().catch(() => false)) break;
                const rel = p.locator('input[type="radio"][name="relationStatus"]:visible').first(); if (await rel.count()) await rel.check();
                await last().click(); await sleep(2500); await idle(p);
            }
            await p.locator('.submissionWizard__loadingReview').waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(1200); await k.snap(`${label}-review`, {steps}, p);
            const since = new Date(Date.now() - 1000), word = flat(await last().innerText()); await last().click(); const d = p.getByRole('dialog').last(); await d.waitFor({timeout: T}); const question = flat(await d.innerText()); await d.getByRole('button').filter({hasText: word}).last().click(); await sleep(3500); await idle(p); const s = await k.snap(`${label}-submitted`, {question}, p);
            return {steps, word, question, landed: flat(s.text.main, 200), mail: await got(C.mail('au'), since)};
        } finally { await b.close(); }
    }
    const seedSubmission = async (C, n, more = {}) => { const r = await app.api.createSubmission({tag: `${C.t}${n}`, context: C.t, submitter: C.u('au'), title: `K4 ${n} ${C.t}`, ...more}); return {id: r.submissionId, rounds: r.reviewRounds || []}; };

    // ------------------------------------------------------------------ disc: td10, A5, Rules 17 and 18
    await part('disc', async (k) => {
        const {page} = k, C = await context('d', {mg: [['manager'], 'Mona', 'Manager'], au: [['author'], 'Ada', 'Author'], se: [['sectionEditor'], 'Sam', 'Section']}); k.F.context = C.t;
        const EMAIL = isOPS ? 'Discussion (Production)' : 'Discussion (Copyediting)', FURTHER = isOPS ? 'Editor Assigned' : 'Request Copyedit', key = isOPS ? 'workflow_5' : 'workflow_4';
        const S = await seedSubmission(C, 'c', {participants: [{username: C.u('se'), role: 'sectionEditor'}], ...(isOPS ? {} : {decisions: ['sendExternalReview', 'accept']})});
        const {ParticipantsPanel, AssignParticipantWindow, NotifyWindow} = pages('StageParticipantsPages.js');
        const offered = async (label) => {
            const o = {'Add discussion': (await addDiscussion(k, wfUrl(C, S.id, key), {label: `${label}-add-discussion`})).options}; const open = async () => { await page.goto('about:blank'); await page.goto(wfUrl(C, S.id, key)); await page.locator(QUERIES).first().waitFor({timeout: T}); await idle(page); await sleep(500); };
            await open(); const p = new ParticipantsPanel(page, C.t, isOPS ? {publicationGroup: 'Preprint'} : {}); await p.openAssign(); const a = new AssignParticipantWindow(page); await a.expectOpen(); await idle(page); o.Assign = await a.templateOptions(); await k.snap(`${label}-assign`, o);
            await open(); await p.openNotify(C.n('se')); const w = new NotifyWindow(page); await w.expectOpen(); await idle(page); o.Notify = await w.templateOptions(); await k.snap(`${label}-notify`, o); return o;
        };
        await k.as(C, 'mg'); const m = manage(k, C); let win; const open = async () => { await m.goto(); await idle(page); ({window: win} = await m.openEmail(EMAIL, {search: false})); return rowsOf(m, win); };
        await k.step('untouched', async () => { const rows = await open(); await k.snap('untouched', rows); return rows; });
        await k.step('messages before', () => offered('before'));
        await k.step('remove asked, cancelled', async () => { await open(); await m.rowButton(m.templateRow(win, FURTHER), 'Remove').click(); const q = await confirmRead(k, 'Remove Template', 'remove-asked'); await m.confirmationButton('Remove Template', 'Cancel').click(); await sleep(900); await idle(page); return {q, atOnce: await rowsOf(m, win), reloaded: await open()}; });
        await k.step('further template edited', async () => { await open(); await m.openTemplate(win, FURTHER); const was = await readForm(page); await m.nameBox().fill('K4 further renamed'); await m.subjectBox().fill('K4 further {$contextName} edited'); const s = await pressSave(k, m, 'further-edited'); await sleep(400); return {was: was.boxes, buttons: was.buttons, save: s, atOnce: await rowsOf(m, win), reloaded: await open()}; });
        await k.step('messages edited', async () => (await addDiscussion(k, wfUrl(C, S.id, key), {choose: 'K4 further renamed', label: 'edited-add-discussion'})));
        await k.step('default edited, reset', async () => { await open(); await m.openTemplate(win, EMAIL); const was = (await readForm(page)).boxes; await m.nameBox().fill('K4 discussion renamed'); await m.subjectBox().fill('K4 discussion subject'); await m.typeBody('K4 discussion body.'); await pressSave(k, m); const edited = await rowsOf(m, win); await m.rowButton(m.templateRow(win, 'K4 discussion renamed'), 'Reset').click(); const q = await confirmRead(k, 'Reset Template', 'reset-asked'); await m.confirmationButton('Reset Template', 'Reset Template').click(); await sleep(1500); await idle(page); const atOnce = await rowsOf(m, win); await open(); await m.openTemplate(win, EMAIL); const now = (await readForm(page)).boxes; return {edited, q, atOnce, same: plain(now) === plain(was), was, now}; });
        await k.step('removed', async () => { await open(); const calls = []; const on = (r) => { if (/emailTemplates/.test(r.url())) calls.push(`${r.request().headers()['x-http-method-override'] || r.request().method()} ${r.status()}`); }; page.on('response', on); await m.rowButton(m.templateRow(win, 'K4 further renamed'), 'Remove').click(); const q = await confirmRead(k, 'Remove Template', 'remove-edited-asked'); await m.confirmationButton('Remove Template', 'Remove Template').click(); await sleep(1500); await idle(page); page.off('response', on); await k.snap('removed'); return {q, calls, atOnce: await rowsOf(m, win), reloaded: await open()}; });
        await k.step('messages after', () => offered('after'));
        await k.step('one added, all reset', async () => {
            await open(); await m.openAddTemplate(win); await m.nameBox().fill('K4 added'); await m.subjectBox().fill('K4 added s'); await m.typeBody('K4 added b'); await pressSave(k, m); const o = {before: await rowsOf(m, win)};
            const other = isOPS ? null : 'Discussion (Submission)'; if (other) { await m.goto(); const e = await m.openEmail(other, {search: false}); await m.openTemplate(e.window, 'Assign Editor'); o.otherWas = (await readForm(page)).boxes; await m.subjectBox().fill('K4 assign edited'); await pressSave(k, m); o.otherRows = await rowsOf(m, e.window); }
            await m.goto(); await m.resetAllButton().click(); o.q = await confirmRead(k, 'Reset All', 'reset-all-asked'); await m.confirmResetAll(); await idle(page); o.after = await open(); await k.snap('reset-all-after'); await m.openTemplate(win, FURTHER); o.further = (await readForm(page)).boxes;
            if (other) { await m.goto(); const e = await m.openEmail(other, {search: false}); await m.openTemplate(e.window, 'Assign Editor'); o.otherSame = plain((await readForm(page)).boxes) === plain(o.otherWas); } return o;
        });
        await k.step('messages after reset all', async () => (await addDiscussion(k, wfUrl(C, S.id, key), {label: 'reset-all-add-discussion'})).options);
    });

    // ------------------------------------------------------------------ ways: the two confirmations
    await part('ways', async (k) => {
        const {page} = k, C = await context('w', {mg: [['manager'], 'Mona', 'Manager']}, {context: FR}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        const prep = async () => { // the default edited and one added template, then the email's window
            await gotoManage(page, m, C, 'en'); let {window: w} = await m.openEmail(MANY, {search: false}); const rows = await m.templateRowsRead(w);
            if (!rows[0].buttons.includes('Reset')) { await m.openTemplate(w, rows[0].name); await m.subjectBox().fill('K4 ways edited'); await pressSave(k, m); }
            if (rows.length < 2) { await m.openAddTemplate(w); await m.nameBox().fill('K4 ways added'); await m.subjectBox().fill('K4 ways added subject'); await m.typeBody('K4 b'); await pressSave(k, m); }
            await gotoManage(page, m, C, 'en'); ({window: w} = await m.openEmail(MANY, {search: false})); return w;
        };
        const BUTTON = {'Reset Template': 'Reset', 'Remove Template': 'Remove'};
        const pressRow = (w, title) => m.templateRows(w).filter({has: page.getByRole('button', {name: BUTTON[title], exact: true})}).first().getByRole('button', {name: BUTTON[title], exact: true}).click();
        for (const title of Object.keys(BUTTON)) for (const way of ['Escape', 'beside', 'Cancel']) await k.step(`${title}: ${way}`, async () => {
            const w = await prep(); const before = await rowsOf(m, w); await pressRow(w, title); await confirmRead(k, title);
            if (way === 'Escape') await page.keyboard.press('Escape'); else if (way === 'beside') await page.mouse.click(400, 850); else await m.confirmationButton(title, 'Cancel').click();
            await sleep(1200); await idle(page); const o = {confirmation: await m.confirmation(title).isVisible().catch(() => false), window: await w.isVisible().catch(() => false)}; await k.snap(`${slug(title)}-${slug(way)}`, o); o.same = o.window ? JSON.stringify(await rowsOf(m, w)) === JSON.stringify(before) : null; await gotoManage(page, m, C, 'en'); const e = await m.openEmail(MANY, {search: false}); o.sameReloaded = JSON.stringify(await rowsOf(m, e.window)) === JSON.stringify(before); return o;
        });
        for (const title of Object.keys(BUTTON)) await k.step(`${title}: pressed twice`, async () => {
            const w = await prep(); const calls = []; const on = (r) => { if (/emailTemplates/.test(r.url())) calls.push(`${r.request().headers()['x-http-method-override'] || r.request().method()} ${r.status()}`); }; page.on('response', on); await pressRow(w, title); await confirmRead(k, title); await m.confirmationButton(title, title).dblclick(); await sleep(2500); await idle(page); page.off('response', on); const s = await k.snap(`${slug(title)}-twice`); return {calls, notices: s.notices, dialog: flat(s.text.dialog, 300), rows: await rowsOf(m, w).catch(() => null)};
        });
        for (const title of Object.keys(BUTTON)) await k.step(`${title}: done already in another tab`, async () => {
            const w = await prep(); const p2 = await k.bctx.newPage(); k.watch(p2); try {
                const m2 = manage(k, C, p2); await gotoManage(p2, m2, C, 'en'); const e = await m2.openEmail(MANY, {search: false}); await m2.templateRows(e.window).filter({has: p2.getByRole('button', {name: BUTTON[title], exact: true})}).first().getByRole('button', {name: BUTTON[title], exact: true}).click(); await m2.confirmationButton(title, title).click(); await sleep(1500); await idle(p2); const second = await rowsOf(m2, e.window);
                const calls = []; const on = async (r) => { if (/emailTemplates/.test(r.url())) calls.push(`${r.request().headers()['x-http-method-override'] || r.request().method()} ${r.status()} ${r.status() === 200 ? '' : flat(await r.text().catch(() => ''), 160)}`); }; page.on('response', on); await pressRow(w, title); await confirmRead(k, title); await m.confirmationButton(title, title).click(); await sleep(2500); await idle(page); page.off('response', on); const s = await k.snap(`${slug(title)}-done-already`); return {second, calls, notices: s.notices, windows: await page.locator('[role="dialog"]:visible').evaluateAll((d) => d.map((x) => x.innerText.replace(/\s+/g, ' ').trim().slice(0, 260))), spinner: await page.locator('.fixed.inset-0.bg-opacity-75').count()};
            } finally { await p2.close(); }
        });
        await k.step('in French', async () => { // both confirmations with the screens in French
            await prep(); await gotoManage(page, m, C, 'fr_CA'); const o = {}; const names = await m.rowsRead(); const frName = await (async () => { const r = names.findIndex((x) => /Demande d'évaluation$|^Soumission acceptée/.test(x.name)); return r < 0 ? null : names[r].name; })(); o.row = frName;
            await m.rows().filter({has: page.locator('.listPanel__itemTitle', {hasText: new RegExp(`^\\s*${frName}\\s*$`)})}).getByRole('button').first().click(); const w = page.getByRole('dialog', {name: frName, exact: true}).last(); await w.locator('.listPanel__item').first().waitFor({timeout: T}); await idle(page); o.rows = await rowsOf(m, w); await k.snap('french-window', o);
            for (const [i, l] of [[0, 'reset'], [1, 'remove']]) { await w.locator('.listPanel__item').nth(i).getByRole('button').last().click(); await sleep(900); const d = page.locator('[role="dialog"]:visible').last(); o[l] = await d.evaluate((x) => ({text: x.innerText.replace(/\s+/g, ' ').trim(), buttons: [...x.querySelectorAll('button')].map((b) => b.innerText.trim())})); await k.snap(`french-${l}`, o[l]); await d.getByRole('button').last().click(); await sleep(900); } return o;
        });
    });

    // ------------------------------------------------------------------ silent: requests the server refuses
    await part('silent', async (k) => {
        const {page} = k, C = await context('q', {mg: [['manager'], 'Mona', 'Manager']}, {context: FR}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        const button = (w, name) => m.templateRows(w).getByRole('button', {name, exact: true}).first();
        const open = async (pg = page, mm = m) => { await gotoManage(pg, mm, C, 'en'); return (await mm.openEmail(MANY, {search: false})).window; };
        const edit = async () => { const w = await open(); await m.openTemplate(w, (await m.templateRowsRead(w))[0].name); await m.subjectBox().fill('K4 silent edited'); await pressSave(k, m); return open(); };
        const now = () => page.evaluate(() => { const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; return {dialogs: [...document.querySelectorAll('[role=dialog]')].filter(vis).map((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 170), buttons: [...d.querySelectorAll('button')].filter(vis).map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (disabled)' : ''}`).slice(-4)})), wheels: [...document.querySelectorAll('.pkpSpinner, [class*="pinner"]')].filter(vis).length, notices: [...document.querySelectorAll('.pkpNotification, .app__notifications *')].filter(vis).map((e) => e.innerText).slice(0, 3), url: location.pathname}; });
        const calls = []; page.on('response', async (r) => { if (/api\/v1\/(emailTemplates|mailables)/.test(r.url()) && r.status() >= 400) calls.push(`${r.request().headers()['x-http-method-override'] || r.request().method()} ${r.status()} ${flat(await r.text().catch(() => ''), 160)}`); });
        /** The state 1, 5 and 12 seconds after the press, then after Escape and after a press beside. */
        const after = async (label) => { const o = {}; await sleep(1000); o['1 s'] = await now(); await sleep(4000); o['5 s'] = await now(); await sleep(7000); o['12 s'] = await now(); await k.snap(label, o); await page.keyboard.press('Escape'); await sleep(1000); o.Escape = await now(); await page.mouse.click(400, 850); await sleep(1000); o.beside = await now(); o.calls = calls.splice(0); return o; };
        await k.step('reset done in another tab', async () => { const w = await edit(); const p2 = await k.bctx.newPage(); k.watch(p2); const m2 = manage(k, C, p2); const w2 = await open(p2, m2); await m2.templateRows(w2).getByRole('button', {name: 'Reset', exact: true}).first().click(); await m2.confirmationButton('Reset Template', 'Reset Template').click(); await sleep(2000); await idle(p2); await p2.close(); calls.splice(0); await button(w, 'Reset').click(); await confirmRead(k, 'Reset Template'); await m.confirmationButton('Reset Template', 'Reset Template').click(); return after('reset-elsewhere'); });
        const signOutElsewhere = async () => { const p2 = await k.bctx.newPage(); await p2.goto(url(C, '/login/signOut')); await idle(p2); await p2.close(); calls.splice(0); };
        const presses = {
            'Reset': async () => { const w = await edit(); await signOutElsewhere(); await button(w, 'Reset').click(); await confirmRead(k, 'Reset Template'); await m.confirmationButton('Reset Template', 'Reset Template').click(); },
            'Remove': async () => { let w = await open(); await m.openAddTemplate(w); await m.nameBox().fill('K4 silent added'); await m.subjectBox().fill('K4 silent added s'); await m.typeBody('K4 b'); await pressSave(k, m); w = await open(); await signOutElsewhere(); await button(w, 'Remove').click(); await confirmRead(k, 'Remove Template'); await m.confirmationButton('Remove Template', 'Remove Template').click(); },
            'Reset All': async () => { await gotoManage(page, m, C, 'en'); await signOutElsewhere(); await m.resetAllButton().click(); await confirmRead(k, 'Reset All'); await m.confirmationButton('Reset All', 'Reset All').click(); },
            'Edit, one template': async () => { await gotoManage(page, m, C, 'en'); await signOutElsewhere(); await m.rows().filter({has: page.locator('.listPanel__itemTitle', {hasText: ONE})}).first().getByRole('button').first().click(); },
            'Edit, several templates': async () => { await gotoManage(page, m, C, 'en'); await signOutElsewhere(); await m.rows().filter({has: page.locator('.listPanel__itemTitle', {hasText: MANY})}).first().getByRole('button').first().click(); },
        };
        for (const [name, press] of Object.entries(presses)) await k.step(`signed out in another tab: ${name}`, async () => { await k.as(C, 'mg'); await press(); return after(`signed-out-${slug(name)}`); });
    });

    // ------------------------------------------------------------------ empty: td13, A9
    await part('empty', async (k) => {
        const {page} = k, C = await context('e', {mg: [['manager'], 'Mona', 'Manager']}, {context: FR}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        const targets = [['default', DEC, DEC], ['default of a discussion email', isOPS ? 'Discussion (Production)' : 'Discussion (Submission)', null], ['further template', isOPS ? 'Discussion (Production)' : 'Discussion (Submission)', isOPS ? 'Editor Assigned' : 'Assign Editor'], ['one-template', ONE, null], ['added', MANY, 'K4 added']];
        const open = async (email, row) => { await gotoManage(page, m, C, 'en'); const e = await m.openEmail(email, {search: false}); if (e.kind === 'several') await m.openTemplate(e.window, row || email); await showFrench(m); return e.window; };
        await k.step('an added template with French', async () => { await gotoManage(page, m, C, 'en'); const e = await m.openEmail(MANY, {search: false}); await m.openAddTemplate(e.window); await showFrench(m); await m.nameBox().fill('K4 added'); await m.subjectBox().fill('K4 s'); await m.typeBody('K4 b'); await m.nameBox('fr_CA').fill('K4 nom'); await m.subjectBox('fr_CA').fill('K4 sujet'); await m.typeBody('K4 corps', {locale: 'fr_CA'}); return pressSave(k, m, 'added'); });
        for (const [kind, email, row] of targets) for (const f of ['name', 'subject', 'body']) await k.step(`${kind}: French ${f} emptied`, async () => {
            const fr = (b) => (f === 'body' ? bare(b['body-fr_CA']).slice(0, 140) : b[`${f}-fr_CA`]);
            const w = await open(email, row); const o = {before: fr((await readForm(page)).boxes)}; if (f === 'body') await m.clearBody('fr_CA'); else await m[`${f}Box`]('fr_CA').fill(''); await page.mouse.move(5, 5); await sleep(300); const s0 = await readForm(page); o.emptied = {shown: fr(s0.boxes), counts: s0.counts}; const s = await pressSave(k, m, `${slug(kind)}-${f}`); o.save = s.calls; o.closed = s.closed; if (s.form) o.errors = s.form.errors;
            if (kind === 'one-template') await m.openEmail(email, {search: false}); else await m.openTemplate(w, row || email); await showFrench(m); o.atOnce = fr((await readForm(page)).boxes); await open(email, row); const now = await readForm(page); o.reloaded = fr(now.boxes); o.counts = now.counts; await k.snap(`${slug(kind)}-${f}-reloaded`); return o;
        });
        await k.step('default: French subject of spaces', async () => { await open(DEC, DEC); await m.subjectBox('fr_CA').fill('   '); const s = await pressSave(k, m, 'spaces'); await open(DEC, DEC); return {save: s.calls, closed: s.closed, errors: s.form && s.form.errors, reloaded: (await readForm(page)).boxes['subject-fr_CA']}; });
        await k.step('default: another French subject', async () => { await open(DEC, DEC); await m.subjectBox('fr_CA').fill('K4 autre sujet'); const s = await pressSave(k, m); const w = await open(DEC, DEC); const kept = (await readForm(page)).boxes['subject-fr_CA']; await m.closeWindow(m.templateWindow()); await m.rowButton(m.templateRows(w).first(), 'Reset').click(); await m.confirmationButton('Reset Template', 'Reset Template').click(); await sleep(1500); await open(DEC, DEC); return {save: s.calls, kept, afterReset: (await readForm(page)).boxes['subject-fr_CA']}; });
    });

    // ------------------------------------------------------------------ uionly: td14, Settings bullet 9
    await part('uionly', async (k) => {
        const {page} = k, C = await context('u', {mg: [['manager'], 'Mona', 'Manager'], se: [['sectionEditor'], 'Sam', 'Section'], au: [['author'], 'Ada', 'Author']}, {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en']}}); k.F.context = C.t;
        const EMAIL = isOPS ? 'Discussion (Production)' : 'Discussion (Submission)', key = isOPS ? 'workflow_5' : 'workflow_1';
        const S = await seedSubmission(C, 's', {participants: [{username: C.u('se'), role: 'sectionEditor'}, {username: C.u('mg'), role: 'manager'}]}); const D = await draft(C, 'w1');
        await k.as(C, 'mg'); const m = manage(k, C);
        const readAll = async () => { const o = {}; for (const [n, r] of [[EMAIL, EMAIL], [DEC, DEC], [ONE, null]]) { await gotoManage(page, m, C, 'en'); const e = await m.openEmail(n, {search: false}); if (r) await m.openTemplate(e.window, (await m.templateRowsRead(e.window))[0].name); const f = await readForm(page); o[n] = {languages: f.languages, counts: f.counts, boxes: Object.fromEntries(Object.entries(f.boxes).map(([x, y]) => [x, bare(y).slice(0, 120)]))}; await k.snap(`form-${slug(n)}`); } return o; };
        await k.step('untouched, in French: add discussion', () => addDiscussion(k, wfUrl(C, S.id, key, 'fr_CA'), {choose: 0, label: 'before-discussion-fr'}));
        await k.step('Edit Template', readAll);
        await k.step('English rewritten', async () => { const o = {}; for (const [n, several] of [[EMAIL, true], [DEC, true], [ONE, false]]) { await gotoManage(page, m, C, 'en'); const e = await m.openEmail(n, {search: false}); if (several) await m.openTemplate(e.window, n); await m.nameBox().fill(`K4 name ${n.slice(0, 12)}`); await m.subjectBox().fill(`K4 rewritten ${n}`); await m.typeBody(`K4 rewritten body ${n}.`); o[n] = (await pressSave(k, m)).calls; } return o; });
        await k.step('language changed on the menu', async () => { await page.goto(url(C, '/dashboard/editorial')); await idle(page); await switchLanguage(page, 'fr_CA'); await k.snap('switched'); return page.url().replace(/^https?:\/\/[^/]+/, ''); });
        for (const who of ['mg', 'se']) {
            await k.as(C, who);
            for (const lang of ['fr_CA', 'en']) await k.step(`${who} ${lang}: add discussion`, () => addDiscussion(k, wfUrl(C, S.id, key, lang), {choose: 0, label: `${who}-${lang}-discussion`}));
            for (const lang of ['fr_CA', 'en']) await k.step(`${who} ${lang}: decline`, async () => { const names = lang === 'en' ? 'Decline Submission' : await (async () => { await page.goto(wfUrl(C, S.id, key, 'fr_CA')); await page.locator('[data-cy="workflow-action-items"]').first().waitFor({timeout: T}); await idle(page); await sleep(800); const b = await page.locator('[data-cy="workflow-action-items"]').first().getByRole('button').allInnerTexts(); return b.map((x) => x.trim()).find((x) => /efus|clin|ejet/i.test(x)) || b.length - 1; })(); return decision(k, wfUrl(C, S.id, key, lang), names, `${who}-${lang}-decline`); });
        }
        await k.step('an author submits in French', () => submitDraft(k, C, D, 'fr_CA', 'author-fr'));
        await k.as(C, 'mg');
        await k.step('"Forms" ticked for French', async () => {
            const {JournalLanguagesTab} = pages('LanguagesPages.js'); const tab = new JournalLanguagesTab(page, C.t, {locale: 'en'}); await tab.goto(); const read = async () => ({columns: await tab.website.columns(), forms: await tab.website.cell('fr_CA', 'formLocale').isChecked(), ui: await tab.website.cell('fr_CA', 'uiLocale').isChecked(), en: await tab.website.cell('en', 'formLocale').isChecked()}); const o = {before: await read()}; await k.snap('languages-before'); const r = await tab.pressWebsite('fr_CA', 'formLocale'); o.alerts = r.alerts; o.status = r.response && r.response.status(); await sleep(800); o.after = await read(); await k.snap('languages-after'); return o;
        });
        await k.step('Edit Template once ticked', readAll);
        await k.step('ticked, in French: add discussion', () => addDiscussion(k, wfUrl(C, S.id, key, 'fr_CA'), {choose: 0, label: 'ticked-discussion-fr'}));
    });

    // ------------------------------------------------------------------ prim: French first, English second
    await part('prim', async (k) => {
        const {page} = k, C = await context('p', {mg: [['manager'], 'Mona', 'Manager']}, {context: {name: {en: 'K4 primary French', fr_CA: 'K4 français premier'}, primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        // the page object waits for the English body, which is here the second language's and hidden
        const openRow = async (add) => { await gotoManage(page, m, C, 'en'); const {window: w} = await m.openEmail(MANY, {search: false}); if (add) await m.openAddTemplate(w); else await m.openTemplate(w, (await m.templateRowsRead(w))[0].name); await sleep(500); return w; };
        await k.step('opens', async () => { await openRow(false); const f = await readForm(page); await k.snap('opens'); await m.languageButton('English').click(); await sleep(600); const g = await readForm(page); await k.snap('english-shown'); await m.languageButton('English').click(); await sleep(600); const h = await readForm(page); const cut = (x) => ({languages: x.languages, labels: x.labels, counts: x.counts, boxes: Object.fromEntries(Object.entries(x.boxes).map(([a, b]) => [a, bare(b).slice(0, 70)]))}); return {opens: cut(f), pressed: cut(g), again: cut(h)}; });
        await k.step('French subject emptied', async () => { await openRow(false); await m.subjectBox('fr_CA').fill(''); const s = await pressSave(k, m, 'french-emptied'); return {calls: s.calls, errors: s.form && s.form.errors}; });
        await k.step('new, English only', async () => { await openRow(true); if (!(await m.nameBox('en').isVisible())) { await m.languageButton('English').click(); await sleep(600); } await m.nameBox('en').fill('K4 n'); await m.subjectBox('en').fill('K4 s'); await m.typeBody('K4 b', {locale: 'en'}); const s = await pressSave(k, m, 'english-only'); return {calls: s.calls, errors: s.form && s.form.errors, footer: s.form && s.form.footer}; });
    });

    // ------------------------------------------------------------------ three: three form languages, on a copy
    await part('three', async (k) => {
        const C = await context('h', {mg: [['manager'], 'Mona', 'Manager']}, {context: FR}); k.F.context = C.t; const own = await ownServer(app); try {
            const b = await launch(own.app); k.watch(b.page); try {
                const p = b.page, {SiteLanguagesList, JournalLanguagesTab} = pages('LanguagesPages.js');
                await k.step('German installed on the copy', async () => { await signIn(p, 'admin'); await idle(p); const s = new SiteLanguagesList(p); await p.goto(`${own.app.baseURL}/index.php/index/en/admin/settings`); await s.openTab(); const w = await s.openInstall(); await w.box('de').check(); const r = await w.save(); return {status: r && r.status(), codes: await s.codes()}; });
                await signIn(p, C.u('mg'), {contextPath: C.t}); await idle(p);
                const tab = new JournalLanguagesTab(p, C.t, {locale: 'en'});
                await k.step('German ticked', async () => { await p.goto(`${own.app.baseURL}/index.php/${C.t}/en/management/settings/website`); await tab.openTab(); const o = {codes: await tab.website.codes()}; for (const c of ['uiLocale', 'formLocale']) { const r = await tab.pressWebsite('de', c); o[c] = {alerts: r.alerts, status: r.response && r.response.status(), on: await tab.website.cell('de', c).isChecked()}; } await k.snap('languages', o, p); return o; });
                const m = manage(k, C, p), open = async () => { await p.goto(`${own.app.baseURL}/index.php/${C.t}/en/management/settings/manageEmails`); await m.waitForList(); await idle(p); const {window: w} = await m.openEmail(MANY, {search: false}); await m.openTemplate(w, (await m.templateRowsRead(w))[0].name); };
                const cut = (x) => ({languages: x.languages, labels: x.labels, counts: x.counts, boxes: Object.fromEntries(Object.entries(x.boxes).map(([a, y]) => [a, bare(y).slice(0, 60)]))});
                await k.step('Edit Template', async () => { await open(); const o = {opens: cut(await readForm(p))}; await k.snap('opens', null, p); for (const l of ['French', 'German']) { await m.languageButton(l).click(); await sleep(600); o[`${l} pressed`] = cut(await readForm(p)); await k.snap(`${slug(l)}-pressed`, null, p); } await m.languageButton('French').click(); await sleep(600); o['French pressed again'] = cut(await readForm(p)); return o; });
            } finally { await b.close(); }
        } finally { own.close(); }
    });

    // ------------------------------------------------------------------ press: td15, OMP3
    await part('press', async (k) => {
        const {page} = k; const c = tag('u56vk4n'), C = {t: c, u: (x) => (x === 'admin' ? x : `${c}${x}`)}; k.F.context = c;
        await k.step('made on screen', async () => {
            await signIn(page, 'admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K4 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); for (const l of ['en', 'fr_CA']) await f.locator(`input[name="supportedLocales"][value="${l}"]`).check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await k.snap('create');
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(2500); await idle(page); return st;
        });
        await signIn(page, 'admin', {contextPath: c}); const m = manage(k, C);
        const readReminder = async (label) => { await gotoManage(page, m, C, 'en'); const names = await m.rowNames(); if (!names.includes('Editorial Reminder')) return {listed: false, count: names.length}; await m.openEmail('Editorial Reminder', {search: false}); const f = await readForm(page); const b = m.languageButton('French'); const has = await b.count(); if (has) await showFrench(m); const g = await readForm(page); await k.snap(label); const cut = (h) => ({journalName: /\{\$journalName\}/.test(h || ''), contextName: /\{\$contextName\}/.test(h || ''), text: bare(h).slice(0, 220)}); return {listed: true, languages: f.languages, en: cut(g.boxes['body-en']), fr: cut(g.boxes['body-fr_CA'])}; };
        await k.step('as created', () => readReminder('as-created'));
        await k.step('"Forms" for French', async () => { const {JournalLanguagesTab} = pages('LanguagesPages.js'); const tab = new JournalLanguagesTab(page, c, {locale: 'en'}); await tab.goto(); const on = async () => tab.website.cell('fr_CA', 'formLocale').isChecked(); const o = {created: await on()}; if (!o.created) { const r = await tab.pressWebsite('fr_CA', 'formLocale'); o.alerts = r.alerts; await sleep(700); o.now = await on(); } await k.snap('forms'); return o; });
        await k.step('French ticked', () => readReminder('ticked'));
        if (isOPS) return;
        // the reminder itself: a seeded context with two editors, one of them working in French
        const E = await context('r', {mg: [['manager'], 'Mona', 'Manager'], fe: [['sectionEditor'], 'Fanny', 'French'], ee: [['sectionEditor'], 'Eric', 'English'], au: [['author'], 'Ada', 'Author']}, {context: FR}); k.F.reminderContext = E.t;
        await seedSubmission(E, 's', {participants: [{username: E.u('fe'), role: 'sectionEditor'}, {username: E.u('ee'), role: 'sectionEditor'}]});
        await k.step('the French editor\'s working language', async () => { const {ProfilePage} = pages('ProfilePage.js'); const b = await launch(app); try { await signIn(b.page, E.u('fe'), {contextPath: E.t}); await b.page.goto(url(E, '/user/profile#contact')); await idle(b.page); const pr = new ProfilePage(b.page, E.t); await b.page.locator('a[href*="contact"], [role=tab]').filter({hasText: /^\s*Contact\s*$/}).first().click().catch(() => {}); await pr.workingLanguageBox('fr_CA').waitFor({timeout: T}); await idle(b.page); await b.page.waitForTimeout(500); await pr.workingLanguageBox('fr_CA').check(); if (await pr.workingLanguageBox('en').isChecked()) await pr.workingLanguageBox('en').uncheck(); const f = pr.form('contact'); if (!(await pr.country().inputValue())) await pr.country().selectOption('CA'); await k.snap('working', null, b.page); await f.locator('button[type="submit"], .submitFormButton').last().click(); await sleep(2000); await idle(b.page); await k.snap('working-saved', null, b.page); return sql(app, `select setting_value from user_settings s join users u using (user_id) where u.username='${E.u('fe')}' and setting_name='locales'`); } finally { await b.close(); } });
        const remind = async () => { const since = new Date(Date.now() - 1000); const cli = JSON.parse(execFileSync('php', [path.join(__dirname, 'cli-editorial-reminder.php'), path.resolve(process.cwd(), app.root), E.t], {cwd: path.resolve(process.cwd(), app.root), env: {...process.env, PKP_CONFIG_FILE: app.configFile}, encoding: 'utf8', timeout: 120000}).trim().split('\n').pop()); await drainJobs(app); const cut = (x) => ({subject: x.subject, count: x.count, journalName: /\{\$journalName\}/.test(x.text + x.html), context: (x.text.includes(E.name)), text: x.text.slice(0, 300), link: (x.html.match(/<a [^>]*>[^<]*(?:\{\$journalName\}|K4 r)[^<]*<\/a>/) || [null])[0]}); return {cli, French: cut(await got(E.mail('fe'), since)), English: cut(await got(E.mail('ee'), since))}; };
        await k.step('reminder as installed', remind);
        await signOut(page); await k.as(E, 'mg'); const me = manage(k, E);
        await k.step('{$journalName} typed in the French body', async () => { await gotoManage(page, me, E, 'en'); await me.openEmail('Editorial Reminder', {search: false}); await showFrench(me); const was = await me.bodyHtml('fr_CA'); await page.evaluate(([i, h]) => { const e = window.tinymce.get(i); e.setContent(h); e.fire('change'); e.fire('input'); e.save(); }, [me.bodyId('fr_CA'), was.replace(/\{\$contextName\}/g, '{$journalName}')]); await sleep(400); const s = await pressSave(k, me, 'journalname-saved'); await gotoManage(page, me, E, 'en'); await me.openEmail('Editorial Reminder', {search: false}); await showFrench(me); await k.snap('journalname-reopened'); return {was: bare(was).slice(0, 220), save: s.calls, now: bare(await me.bodyHtml('fr_CA')).slice(0, 220)}; });
        await k.step('reminder with it', remind);
        await k.step('corrected by hand', async () => { await gotoManage(page, me, E, 'en'); await me.openEmail('Editorial Reminder', {search: false}); await showFrench(me); await me.typeBody('K4 {$recipientName}, {$numberOfSubmissions} dans {$contextName}.', {locale: 'fr_CA'}); const s = await pressSave(k, me); return {save: s.calls, mail: await remind()}; });
    });

    // ------------------------------------------------------------------ ack: A10, A12
    await part('ack', async (k) => {
        const {page} = k, C = await context('a', {mg: [['manager'], 'Mona', 'Manager'], au: [['author'], 'Ada', 'Author']}, {context: FR}); k.F.context = C.t; const D = [await draft(C, 'a1'), await draft(C, 'a2'), await draft(C, 'a3')];
        await k.step('submitted in French', async () => { const v = await submitDraft(k, C, D[0], 'fr_CA', 'french'); return {...v, revue: v.mail.text.match(/[^.:]*\brevue\b[^.:]*/g)}; });
        await k.step('submitted in English', () => submitDraft(k, C, D[1], 'en', 'english'));
        await k.as(C, 'mg'); const m = manage(k, C);
        await k.step('the French list', async () => {
            await gotoManage(page, m, C, 'fr_CA'); const s = await k.snap('french-list'); const rows = await m.rows().evaluateAll((e) => e.map((i) => ({name: i.querySelector('.listPanel__itemTitle').innerText.trim(), text: ((i.querySelector('.listPanel__itemSubtitle') || {}).innerText || '').trim(), shown: [...i.querySelectorAll('button [aria-hidden="true"]')].map((x) => x.innerText.trim()).join('|'), read: [...i.querySelectorAll('button .-screenReader, button .pkp_screen_reader')].map((x) => x.innerText.trim()).join('|'), button: [...i.querySelectorAll('button')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join('|')})));
            const count = (f) => rows.reduce((a, r) => { a[f(r)] = (a[f(r)] || 0) + 1; return a; }, {});
            return {rows: rows.length, shown: count((r) => r.shown), readStartsModifier: rows.filter((r) => /Modifier/.test(r.read || r.button)).length, revue: rows.filter((r) => /\brevue\b/.test(`${r.name} ${r.text}`)).map((r) => `${r.name}: ${r.text.slice(0, 150)}`), outside: flat(await page.evaluate(() => { const x = document.querySelector('main').cloneNode(true); x.querySelectorAll('.listPanel__item').forEach((e) => e.remove()); return x.textContent; }), 1800), header: flat(s.text.header, 300)};
        });
        await k.step('"User Created" in French', async () => { await gotoManage(page, m, C, 'en'); const e = await m.openEmail('User Created', {search: false}); if (e.kind === 'several') await m.openTemplate(e.window, 'User Created'); await showFrench(m); const b = (await readForm(page)).boxes; await k.snap('user-created'); return {subject: b['subject-fr_CA'], body: bare(b['body-fr_CA'])}; });
        await k.step('the French window', async () => { await gotoManage(page, m, C, 'fr_CA'); await m.rows().filter({hasText: 'Confirmation de soumission'}).first().getByRole('button').first().click(); await page.locator('.manageEmails__templateForm').last().waitFor({timeout: T}); await idle(page); await sleep(900); const s = await k.snap('french-window'); const f = await readForm(page); return {title: f.title, languages: f.languages, labels: f.labels, buttons: f.buttons, counts: f.counts, dialog: flat(s.text.dialog, 600)}; });
        await k.step('corrected by a manager', async () => { await gotoManage(page, m, C, 'en'); await m.openEmail(ONE, {search: false}); await showFrench(m); await m.subjectBox('fr_CA').fill('K4 sujet corrigé'); await m.typeBody('K4 corps corrigé pour {$recipientName}.', {locale: 'fr_CA'}); const s = await pressSave(k, m); return {save: s.calls, sent: await submitDraft(k, C, D[2], 'fr_CA', 'corrected')}; });
    });

    // ------------------------------------------------------------------ revue: A10, how far the journal's wording reaches
    if (!isOJS) await part('revue', async (k) => {
        const {page} = k, C = await context('j', {mg: [['manager'], 'Mona', 'Manager']}, {context: FR}); k.F.context = C.t; await k.as(C, 'mg'); const m = manage(k, C);
        await gotoManage(page, m, C, 'en'); const names = await m.rowNames(); k.F.emails = names.length; k.F.read = 0; k.F.revue = {};
        const look = async (label) => { await showFrench(m); const b = (await readForm(page)).boxes; k.F.read++; const hits = Object.entries(b).filter(([x, y]) => /fr_CA/.test(x) && /\brevue\b/i.test(bare(y))).map(([x, y]) => `${x.replace('-fr_CA', '')}: ${(bare(y).match(/.{0,60}\brevue\b.{0,40}/i) || [''])[0]}`); if (hits.length) { k.F.revue[label] = hits; await k.snap(slug(label)); } };
        for (const n of names) await k.step(`read ${n}`, async () => {
            const e = await m.openEmail(n, {search: false}); if (e.kind === 'one') { await look(n); await m.closeWindow(m.templateWindow()); return undefined; }
            for (const r of await m.templateRowsRead(e.window)) { await m.openTemplate(e.window, r.name); await look(`${n} › ${r.name}`); await m.closeWindow(m.templateWindow()); } await m.closeWindow(e.window); return undefined;
        });
        await k.step('which', async () => k.F.revue);
    });

    // ------------------------------------------------------------------ levels
    await part('levels', async (k) => {
        const {page} = k, C = await context('v', {mg: [['manager'], 'Mona', 'Manager'], ...(isOPS ? {} : {ed: [['editor'], 'Eda', 'Editor'], pe: [['productionEditor'], 'Pat', 'Production']})}, {context: FR}); k.F.context = C.t; const m = manage(k, C);
        for (const as of ['mg', ...(isOPS ? [] : ['ed', 'pe']), 'admin', 'admin, no role there']) {
            const who = as.split(',')[0]; if (as !== who) await k.step('admin holds no role there', async () => { sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${C.id})`); return sql(app, `select count(*) from user_user_groups x join user_groups g using (user_group_id) where g.context_id=${C.id} and x.user_id=(select user_id from users where username='admin')`); });
            await k.step(as, async () => {
                await signOut(page).catch(() => {}); await signIn(page, C.u(who), {contextPath: C.t}); await page.goto(url(C, '/management/settings/manageEmails')); await idle(page); if (/authorizationDenied/.test(page.url())) { const s = await k.snap(`${slug(as)}-denied`); return {denied: flat(s.text.main, 300)}; }
                await m.waitForList(); const {window: w} = await m.openEmail(MANY, {search: false}); const o = {untouched: await rowsOf(m, w)}; await m.openTemplate(w, MANY); o.languages = (await readForm(page)).languages; await showFrench(m); await m.subjectBox('fr_CA').fill('K4 fr'); o.edit = (await pressSave(k, m)).calls;
                await m.openAddTemplate(w); await m.nameBox().fill('K4 added'); await m.subjectBox().fill('K4 s'); await m.typeBody('K4 b'); await pressSave(k, m); o.rows = await rowsOf(m, w); await k.snap(`${slug(as)}-rows`);
                await m.rowButton(m.templateRow(w, MANY), 'Reset').click(); o.reset = (await confirmRead(k, 'Reset Template')).buttons; await m.confirmationButton('Reset Template', 'Reset Template').click(); await sleep(1500); await idle(page); await m.rowButton(m.templateRow(w, 'K4 added'), 'Remove').click(); o.remove = (await confirmRead(k, 'Remove Template')).buttons; await m.confirmationButton('Remove Template', 'Remove Template').click(); await sleep(1500); await idle(page); o.after = await rowsOf(m, w); return o;
            });
        }
    });

    // ------------------------------------------------------------------ seeded: read only
    await part('seeded', async (k) => {
        const {page} = k; await signIn(page, 'manager.maya', {contextPath: app.contextPath}); await idle(page); const {JournalLanguagesTab} = pages('LanguagesPages.js');
        await k.step('languages', async () => { const tab = new JournalLanguagesTab(page, app.contextPath, {locale: 'en'}); await tab.goto(); const o = {columns: await tab.website.columns()}; for (const c of await tab.website.codes()) o[c] = {ui: await tab.website.cell(c, 'uiLocale').isChecked(), forms: await tab.website.cell(c, 'formLocale').isChecked(), primary: await tab.website.cell(c, 'contextPrimary').isChecked()}; await k.snap('languages', o); return o; });
        await k.step('window', async () => { const C = {t: app.contextPath}, m = manage(k, C); await gotoManage(page, m, C, 'en'); const e = await m.openEmail(MANY, {search: false}); await m.openTemplate(e.window, MANY); const f = await readForm(page); await k.snap('window'); return {languages: f.languages, labels: f.labels, counts: f.counts, buttons: f.buttons}; });
    });
});
