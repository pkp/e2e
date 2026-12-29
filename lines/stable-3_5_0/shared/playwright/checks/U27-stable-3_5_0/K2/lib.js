// U27 "Reviewer assignment & management" on stable-3_5_0, claim check K2: helpers of k2.js (the entry script,
// which says how to run it). Bookkeeping, one browser per role, and the "Add Reviewer" window as data: its list,
// its filters, its request form, its submit. Nothing here asserts.
const fs = require('fs');
const path = require('path');
const kit = require('../../../probe');
const {launch, signIn, screen, shot, record, idle, tag, sql} = kit;

const RUN = process.env.PROBE_RUN || 's0';
const T = 30000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const LINE = path.resolve(__dirname, '../../../../..');

module.exports = (app) => {
    const isOMP = app.name === 'omp';
    const A = app.name;
    const T0 = Date.now();
    const log = (...a) => console.log(`[k2 ${RUN} ${A} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const state = {part: 'x'};
    const SEND = isOMP ? ['skipInternalReview'] : ['sendExternalReview'];
    const RR = (o = {}) => (isOMP ? {stage: 'external', ...o} : o);
    const db = (q) => String(sql(app, q)).trim();

    // ---- bookkeeping --------------------------------------------------------
    const fact = (k, v) => { record(`${state.part}-facts`, {[k]: v}, {merge: true}); log(`[${state.part}.${k}]`, (typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 1800)); };
    async function sect(name, fn) {
        const o = {};
        try { await fn(o); } catch (e) {
            o.FAILED = flat(e.stack || e, 900);
            log(`[${state.part}.${name} FAILED]`, o.FAILED);
            for (const b of browsers.slice(-1)) o.failSnap = await snap(b, `${name}-FAILED`).then((s) => s.name).catch(() => null);
        }
        fact(name, o);
        return o;
    }
    async function part(name, fn) {
        state.part = name;
        log(`== part ${name}`);
        try { await fn(); } catch (e) { log(`[${name} FAILED]`, flat(e.stack || e, 900)); fact('PART-FAILED', flat(e.stack || e, 900)); }
        await closeAll();
    }

    // ---- browsers -----------------------------------------------------------
    const browsers = [];
    async function actor(username, ctx) {
        const b = await launch(app);
        b.page.setDefaultTimeout(T);
        const a = {...b, username, ctx, native: [], net: [], answer: 'accept'};
        b.page.on('dialog', async (d) => {
            const how = d.type() === 'beforeunload' ? 'accept' : a.answer;
            a.native.push({at: Date.now(), type: d.type(), message: flat(d.message(), 300), answered: how});
            if (how === 'accept') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {});
        });
        b.page.on('response', async (r) => {
            const u = r.url().replace(/^https?:\/\/[^/]+/, '');
            if (!/\/api\/|\$\$\$call\$\$\$/.test(u) && r.status() < 400) return;
            const e = {at: Date.now(), m: r.request().method(), s: r.status(), u: decodeURIComponent(u).slice(0, 260)};
            a.net.push(e);
            if (/\$\$\$call\$\$\$/.test(u)) { const j = await r.json().catch(() => null); if (j) { e.json = j.status; if (/autocomplete|not-assigned|suggest/.test(u)) e.content = j.content; } }
        });
        a.since = (t0) => ({net: a.net.filter((x) => x.at >= t0).map(({at, ...x}) => x), dialogs: a.native.filter((x) => x.at >= t0).map(({at, ...x}) => x)});
        browsers.push(a);
        if (username) { await signIn(b.page, username, {contextPath: ctx}); await idle(b.page); }
        return a;
    }
    async function closeAll() { while (browsers.length) await browsers.pop().close().catch(() => {}); }
    let n = 0;
    async function snap(a, label, {png = true} = {}) {
        let s;
        try { s = await screen(a.page); } catch (e) { s = {url: a.page.url(), screenError: flat(e.message, 200)}; }
        const name = `${state.part}-${String(++n).padStart(3, '0')}-${label}`;
        record(name, s);
        if (png) await shot(a.page, name).catch(() => {});
        return {name: `${name}-${RUN}-${A}`, notices: s.notices, s};
    }

    // ---- seeds --------------------------------------------------------------
    /** people: {key: [given, family, roles, extra?]} */
    async function context(prefix, people, extra = {}) {
        const J = tag(`u27vk2${prefix}`);
        const u = {}, name = {};
        const users = Object.entries(people).map(([k, [g, f, roles, more]]) => {
            u[k] = `${J}${k.toLowerCase()}`; name[k] = `${g} ${f}`;
            return {username: u[k], givenName: g, familyName: f, roles, ...(more || {})};
        });
        const {context: cx, admin, ...rest} = extra;
        if (admin) users.push({username: 'admin', roles: admin});
        const r = await app.api.createContext({tag: J, context: {name: `K2 ${prefix} ${J}`, contactName: 'Connie Contact', contactEmail: `${J}c@mail.test`, ...(cx || {})}, users, ...rest});
        fact(`context-${prefix}`, {J, id: r.contextId, users: u});
        return {J, id: r.contextId, u, name, r};
    }
    const PDF = 'article.pdf';
    async function submission(c, suffix, spec = {}) {
        const t = `${c.J}${suffix}`;
        const r = await app.api.createSubmission({tag: t, context: c.J, submitter: c.u.au, title: `Study ${t}`, decisions: SEND, ...spec});
        fact(`seed-${suffix}`, {id: r.submissionId, rounds: r.reviewRounds});
        return {id: r.submissionId, rounds: r.reviewRounds || [], ctx: c.J, title: `Study ${t}`};
    }
    const mail = (u) => `${u}@mail.test`;

    // ---- the workflow and the Reviewers panel --------------------------------
    const wfUrl = (s, round) => `/index.php/${s.ctx}/dashboard/editorial?workflowSubmissionId=${s.id}${round ? `&workflowMenuKey=workflow_${round.stageId}_${round.id}` : ''}`;
    async function openWf(a, s, round = s.rounds[s.rounds.length - 1]) {
        await a.page.goto(`/index.php/${s.ctx}/user/profile`).catch(() => {});
        await a.page.goto(wfUrl(s, round));
        await idle(a.page);
        await a.page.getByRole('table', {name: 'Reviewers', exact: true}).waitFor({timeout: T}).catch(() => {});
        await idle(a.page);
    }
    const heading = (a) => a.page.getByRole('heading', {name: /^Workflow:/}).first().innerText().then((x) => flat(x, 140)).catch(() => null);
    const rows = (a) => a.page.locator('[data-cy="reviewer-manager"] tbody tr').allInnerTexts().then((x) => x.map((r) => flat(r, 200))).catch(() => null);
    async function rowsReloaded(a, s, round) { await openWf(a, s, round); return rows(a); }

    // ---- the Add Reviewer window ----------------------------------------------
    const win = (a) => a.page.getByRole('dialog').filter({has: a.page.locator('#advancedReviewerSearch, form#createReviewerForm, form#enrollExistingReviewerForm')}).last();
    const isOpen = (a) => win(a).isVisible().catch(() => false);
    const lp = (a) => win(a).locator('.listPanel--selectReviewer:not(.reviewer-sugestions-list)');
    async function letterReady(a) {
        await a.page.waitForFunction(() => {
            const all = [...document.querySelectorAll('#reviewerFormFooter textarea[name="personalMessage"]')];
            const ta = all[all.length - 1]; const mce = window.tinyMCE || window.tinymce;
            return !!(ta && mce && mce.get(ta.id) && mce.get(ta.id).initialized);
        }, null, {timeout: T}).catch(() => log('letter editor not ready'));
    }
    async function openAdd(a) {
        await sleep(700);
        await a.page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await lp(a).locator('input.pkpSearch__input').waitFor({timeout: T});
        await letterReady(a); await idle(a.page);
        return win(a);
    }
    /** Every entry of the window's list as data. */
    const entries = (a) => lp(a).locator('.listPanel__item').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => {
        const f = (x) => (x ? x.textContent.replace(/\s+/g, ' ').trim() : null);
        const br = e.querySelector('.listPanel__item--reviewer__brief');
        return {
            title: f(e.querySelector('.listPanel__itemTitle')), affiliation: f(e.querySelector('.listPanel__item--reviewer__affiliation')),
            orcid: [...e.querySelectorAll('.listPanel__item--reviewer__orcid a')].map((x) => ({text: f(x), href: x.getAttribute('href'), target: x.target, svg: (x.querySelector('svg') || {outerHTML: ''}).outerHTML.replace(/\s+/g, ' ').slice(0, 160)}))[0] || null,
            active: f(e.querySelector('.listPanel__item--reviewer__active')), rating: f(e.querySelector('.listPanel__item--reviewer__rating .-screenReader')),
            stars: e.querySelectorAll('.listPanel__item--reviewer__rating svg').length,
            completed: br && f(br.querySelector('.listPanel__item--reviewer__complete')), last: br && f(br.querySelector('.listPanel__item--reviewer__last')), interests: br && f(br.querySelector('.listPanel__item--reviewer__interests')),
            badges: [...e.querySelectorAll('.pkpBadge')].map(f), notices: [...e.querySelectorAll('.listPanel__item--reviewer__notice')].map(f),
            dimmed: !!e.querySelector('.-isAssigned') || e.classList.contains('-isAssigned'), opacity: getComputedStyle(e.querySelector('.listPanel__itemIdentity') || e).opacity,
            buttons: [...e.querySelectorAll('button')].map((b) => ({seen: [...b.childNodes].filter((c) => !(c.classList && c.classList.contains('-screenReader'))).map((c) => c.textContent).join(' ').replace(/\s+/g, ' ').trim(), sr: f(b.querySelector('.-screenReader'))})),
        };
    }));
    const entry = (a, name) => lp(a).locator('.listPanel__item').filter({hasText: name}).first();
    const names = async (a) => (await entries(a)).map((e) => flat(e.title.replace(/^\d+ active /, ''), 60));
    async function expand(a, name) {
        const e = entry(a, name);
        await e.getByRole('button', {name: `Show more details about ${name}`, exact: true}).click();
        await e.locator('.listPanel__itemExpanded').waitFor({timeout: 10000});
        const r = await e.locator('.listPanel__itemExpanded li').evaluateAll((lis) => lis.map((li) => li.innerText.replace(/\s+/g, ' ').trim()));
        return r;
    }
    const emptyText = (a) => lp(a).locator('.listPanel__empty').allInnerTexts().then((x) => x.map((y) => flat(y))).catch(() => null);
    const listNet = (r) => r.net.filter((x) => /users\/reviewers/.test(x.u)).map((x) => `${x.s} ${x.u.replace(/^.*\?/, '').replace(/&?(contextId|reviewRoundId|submissionId|count)=\d+/g, '')}`);
    async function type(a, phrase, {enter = false} = {}) {
        const t0 = Date.now(); const box = lp(a).locator('input.pkpSearch__input');
        await box.click(); await box.press('ControlOrMeta+a'); await box.press('Delete'); await sleep(100);
        await box.pressSequentially(phrase, {delay: 20}); if (enter) await box.press('Enter');
        await sleep(1200); await idle(a.page); await sleep(300);
        return {box: await box.inputValue(), names: await names(a).catch(() => null), empty: await emptyText(a), requests: listNet(a.since(t0))};
    }
    async function pick(a, name, {button = /^(Select|Reassign) /} = {}) {
        await letterReady(a);
        await entry(a, name).getByRole('button', {name: button}).first().click();
        await win(a).locator('#regularReviewerForm').waitFor({timeout: T});
        await win(a).locator('input[name="responseDueDate-removed"]').first().waitFor({timeout: T});
        await idle(a.page); await sleep(900);
    }
    /** The request form (any mode) as data: the visible lines in order, every control, the letter. */
    async function form(a) {
        const w = win(a);
        const r = await w.evaluate((el) => {
            const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const lab = (e) => { const l = (e.id && el.querySelector(`label[for="${CSS.escape(e.id)}"]`)) || e.closest('label'); return l ? f(l.textContent) : null; };
            const mce = window.tinyMCE || window.tinymce;
            const areas = [...el.querySelectorAll('textarea[name="personalMessage"]')];
            const ed = areas.length && mce ? mce.get(areas[areas.length - 1].id) : null;
            const warn = el.querySelector('[id^="noFilesWarning"], #noFilesWarning');
            return {
                lines: (el.innerText || '').split('\n').map(f).filter(Boolean),
                controls: [...el.querySelectorAll('input, select, textarea, button, a')].filter((e) => e.type !== 'hidden' && vis(e)).map((e) => ({
                    tag: e.tagName.toLowerCase() + (e.type && e.tagName === 'INPUT' ? `:${e.type}` : ''), name: e.name || undefined, text: ['A', 'BUTTON'].includes(e.tagName) ? f(e.textContent) || e.getAttribute('aria-label') : undefined,
                    label: ['A', 'BUTTON'].includes(e.tagName) ? undefined : lab(e), value: ['checkbox', 'radio'].includes(e.type) ? undefined : (['INPUT', 'TEXTAREA'].includes(e.tagName) ? e.value.slice(0, 80) : undefined),
                    checked: ['checkbox', 'radio'].includes(e.type) ? e.checked : undefined, disabled: e.disabled || undefined,
                    options: e.tagName === 'SELECT' ? [...e.options].map((o) => `${o.selected ? '*' : ''}${f(o.textContent)}`) : undefined})),
                selected: f((el.querySelector('.selected_reviewer') || {}).innerText), chooser: [...el.querySelectorAll('select[name="template"]')].filter(vis).map((s) => [...s.options].map((o) => `${o.selected ? '*' : ''}${f(o.textContent)}`))[0] || null,
                templateHidden: (el.querySelector('input[type=hidden][name="template"]') || {}).value, letter: ed ? ed.getContent({format: 'text'}).replace(/\n+/g, ' | ').slice(0, 900) : null, letterHtmlLength: ed ? ed.getContent().length : null,
                dates: Object.fromEntries(['responseDueDate', 'reviewDueDate'].map((k) => [k, {box: (el.querySelector(`input[name="${k}-removed"]`) || {}).value, posts: (el.querySelector(`input[type=hidden][name="${k}"]`) || {}).value}])),
                types: [...el.querySelectorAll('input[name="reviewMethod"]')].map((e) => `${e.checked ? '*' : ''}${lab(e)}`), reviewForm: [...el.querySelectorAll('select[name="reviewFormId"]')].map((s) => [...s.options].map((o) => `${o.selected ? '*' : ''}${f(o.textContent)}`))[0] || null,
                userGroup: [...el.querySelectorAll('select[name="userGroupId"]')].filter(vis).map((s) => [...s.options].map((o) => `${o.selected ? '*' : ''}${f(o.textContent)}`))[0] || null,
                masthead: [...el.querySelectorAll('input[name="masthead"], input#masthead')].map((e) => ({checked: e.checked, disabled: e.disabled, visible: vis(e), label: lab(e)})),
                noFiles: warn ? {visible: vis(warn), text: f(warn.innerText)} : null, files: [...el.querySelectorAll('input[name^="selectedFiles"]')].map((e) => ({checked: e.checked, visible: vis(e), row: f((e.closest('tr') || {}).innerText)})),
                filesOpen: [...el.querySelectorAll('#filesAccordian a')].filter(vis).map((x) => f(x.textContent)).filter(Boolean),
            };
        });
        return r;
    }
    /** Press the window's own "Add Reviewer" and read what came of it (nothing else is pressed). */
    async function submit(a, label, {expectFail = false} = {}) {
        const w = win(a); const t0 = Date.now(); const since = new Date(t0 - 1000);
        const answered = a.page.waitForResponse((r) => /(update|create|enroll)-?reviewer/i.test(r.url()) && r.request().method() === 'POST', {timeout: expectFail ? 6000 : T}).catch(() => null);
        await w.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        const r = await answered;
        const o = {answer: r ? {status: r.status(), body: flat(await r.text().catch(() => null), 200)} : 'no request'};
        await sleep(1500);
        const s1 = await snap(a, `${label}-after`);
        o.notices = s1.notices; o.snap = s1.name;
        if (!expectFail) await w.waitFor({state: 'hidden', timeout: 15000}).catch(() => {});
        else await sleep(3500);
        await idle(a.page);
        o.windowOpen = await isOpen(a);
        if (o.windowOpen) {
            const b = w.getByRole('button', {name: 'Add Reviewer', exact: true});
            o.button = await b.evaluate((e) => ({disabled: e.disabled, cls: e.className})).catch(() => null);
            o.spinner = await w.locator('.pkp_spinner, .is_visible.pkp_spinner').evaluateAll((els) => els.filter((e) => e.getClientRects().length && getComputedStyle(e).opacity !== '0').length).catch(() => null);
            o.errors = await errors(a);
            const s2 = await snap(a, `${label}-after-2`); o.notices2 = s2.notices; o.snap2 = s2.name;
        }
        const x = a.since(t0); o.dialogs = x.dialogs; o.bad = x.net.filter((e) => e.s >= 400); o.posts = x.net.filter((e) => e.m === 'POST').map((e) => `${e.s} ${e.u.slice(-90)}`);
        o.rows = await rows(a); o.t0 = since;
        return o;
    }
    const errors = (a) => win(a).locator('label.error, .error, .sub_label.error, .notifyFormError, .pkp_form_error').evaluateAll((els) => els.filter((e) => e.getClientRects().length && e.innerText && e.innerText.trim()).map((e) => `${e.tagName.toLowerCase()}.${e.className}: ${e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160)}`));
    /** Leave the window by its bottom "Cancel" link or its top "Close"; what asked, and whether it went. */
    async function leave(a, how, answer = 'accept', label) {
        const t0 = Date.now(); a.answer = answer;
        const w = win(a);
        const cancel = w.locator('a.cancelButton:visible, a:visible').filter({hasText: /^\s*Cancel\s*$/}).last();
        const noCancelLink = how === 'cancel' && !(await cancel.count()); // the list shows no "Cancel" until a reviewer is picked
        if (how === 'cancel' && !noCancelLink) await cancel.click();
        else await w.getByRole('button', {name: 'Close', exact: true}).first().click();
        await sleep(1600); await idle(a.page);
        const o = {how, noCancelLink: noCancelLink || undefined, answer, asked: a.since(t0).dialogs, requests: a.since(t0).net.map((x) => `${x.m} ${x.s} ${x.u.slice(0, 100)}`), stillOpen: await isOpen(a)};
        const s = await snap(a, label || `left-${how}-${answer}`, {png: false}); o.snap = s.name; o.notices = s.notices;
        a.answer = 'accept';
        await sleep(600);
        return o;
    }
    /** Type a date; `blur: false` leaves the caret in the box. */
    async function typeDate(a, field, value, {blur = true} = {}) {
        const box = win(a).locator(`input[name="${field}-removed"]`).first();
        await box.click(); await box.press('ControlOrMeta+a'); await box.press('Delete'); await box.pressSequentially(value, {delay: 25});
        if (blur) { await box.press('Tab'); await sleep(400); }
        return {box: await box.inputValue(), posts: await win(a).locator(`input[type="hidden"][name="${field}"]`).first().inputValue().catch(() => null)};
    }
    const day = (d) => { const x = new Date(); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };

    // ---- mail, tasks, log ------------------------------------------------------
    async function mails(to, since, {wait = 8000, atLeast = 1} = {}) {
        const end = Date.now() + wait; let list = [];
        do { list = (await app.mail._search({to, since})).messages || []; if (list.length >= atLeast) break; await sleep(500); } while (Date.now() < end);
        const out = [];
        for (const m of list) {
            const f = await app.mail.fullMessage(m.ID);
            out.push({subject: m.Subject, from: f.From, replyTo: f.ReplyTo, text: flat(f.Text, 1800), html: (f.HTML || '').slice(0, 6000)});
        }
        return out;
    }
    const brief = (ms) => ms.map((m) => ({subject: m.subject, from: m.from, replyTo: m.replyTo, text: flat(m.text, 500)}));
    async function tasksOf(username, ctx, label) {
        const a = await actor(username, ctx);
        await a.page.goto(`/index.php/${ctx}/user/profile`); await idle(a.page);
        const bell = a.page.getByRole('button', {name: /^Tasks/}).first();
        await bell.waitFor({timeout: T}); await bell.click();
        const dlg = a.page.getByRole('dialog').filter({has: a.page.getByRole('heading', {name: 'Tasks', exact: true})});
        await dlg.locator('table').first().waitFor({timeout: 45000}); await idle(a.page);
        const r = await dlg.locator('table tbody tr').filter({visible: true}).allInnerTexts();
        const s = await snap(a, label);
        return {rows: r.map((x) => flat(x, 260)), snap: s.name, a};
    }
    async function activityLog(a, s, label) {
        await openWf(a, s);
        await a.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        const d = a.page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'}).last();
        await d.locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {}); await idle(a.page);
        const r = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 260));
        const sn = await snap(a, label);
        await d.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(900);
        return {rows: r, snap: sn.name};
    }
    return {app, A, isOMP, RUN, T, LINE, SEND, RR, PDF, log, state, db, fact, sect, part, actor, closeAll, snap, context, submission, mail, wfUrl, openWf, heading, rows, rowsReloaded,
        win, isOpen, lp, letterReady, openAdd, entries, entry, names, expand, emptyText, listNet, type, pick, form, submit, errors, leave, typeDate, day, mails, brief, tasksOf, activityLog, sleep, flat, idle, kit};
};
