// U52 on stable-3_5_0, claim check chunk K3: requesting and paying the APC and the reader fees: the request, its email and task, the
// payment pages of both methods, "Send notification of payment", the switched-off journal (spec
// lines/stable-3_5_0/docs/specs/U52-payments-and-apcs.md: Fields, the manual page; Rules 8 to 12; Side effects, the emails and the task;
// Settings 9; register A3 A8 A10 A14; note v2).
//
// One script, no state file: every part seeds its own scratch contexts (tag prefix u52cc<part>). PART= one or more, comma separated:
//   req   OJS  Rules 8 to 11, Side effects: "Request publication fee" (Accept and Skip Review, Section Editor; one Author assigned, one
//              assigned as co-author, one contributor not assigned) and "Waive" with "Skip this email" (Accept Submission, Journal
//              Manager), at 50 USD, then at 1234.5 EUR changed on screen; the emails, tasks, editor's side; the link signed out, Login,
//              the page, "Send notification of payment", its page reloaded, Back and pressed again, "Continue" and
//              the browser's Back from it; the menu and the
//              list afterwards; the task deleted; the addresses naming no request, per permission level
//   tpl   OJS  Settings 9: "Manage Emails", its rows on payment, "Payment Request" edited, the next request's email
//   off   OJS  Rule 9 last bullet, A3, A14 with the manual method: instructions emptied (task, email link, a page already open),
//              "Enable" unticked (task, link, notification, the publish window before and after, the task deleted)
//   ppoff OJS  A3 with "Paypal Fee Payment": "Enable" unticked, "Account Name" emptied
//   pp    OJS  v2, A10: the PayPal page's heading, breadcrumb, tab title, sentence, for the APC and an article, "Test Mode" unticked
//              and ticked, "Client ID"/"Secret" "x" and empty; the "Payment" page as the control; back to the manual method
//   sub   OJS  Fields "Title"/"Fee"; Rule 10 "Continue"; A8: a subscription bought, one renewed, one costing 0, an article, an issue,
//              the typed membership address with and without a fee; a journal with no current issue
//   mem   OJS  A3's membership page: payments never set up (a seeded journal and one made on "Create Journal"), "Enable" unticked,
//              instructions emptied, set up again (the control)
//   omp   OMP  Rule 9, a press: "Purchase" signed out as a Reader and a Press Manager, the page, the notification, A14
//   omppp OMP  v2, A10 on a press; A3 on a press ("Account Name" emptied)
//   ops   OPS  the absence control: the payment addresses
// main's kept scripts cover part of the same lines and run on this version too (env PHASES=, RUN=/PROBE_RUN=): shared/playwright/checks/
// U52/K3/k3.js (req pay td7 tpl off off2 pp sub subiss sweep), U52/I1/i1.js (inc: the addresses naming no method), U52/I29/i29.js.
//
// Each part twice, PROBE_RUN=s1 then s2, one app per call:
//   PART=req,tpl,off,ppoff,pp,sub,mem PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U52-stable-3_5_0 PROBE_AGENT=ccK3 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U52-stable-3_5_0/K3/k3.js
// Facts: k3-<part>-facts-<run>-<app>.json; each screen <part>-<label>-<run>-<app>.json / .png. Records, asserts nothing.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, users} = require('../../../probe');
const {LoginPage} = require('../../../pages/LoginPage.js');
const {WorkflowPage} = require('../../../pages/WorkflowPage.js');

const ALL = {ojs: ['req', 'tpl', 'off', 'ppoff', 'pp', 'sub', 'mem'], omp: ['omp', 'omppp'], ops: ['ops']};
const T = 45_000;
const INSTR = 'Pay by bank transfer to account 123.\nQuote your submission number.';
const PDF = path.resolve(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/article.pdf');
const NOTIFY = 'Send notification of payment';
const MANUAL_MAIL = 'Manual Payment Notification';
const REQUEST_MAIL = 'Payment Request Notification';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    const parts = (process.env.PART ? process.env.PART.split(',') : ALL[app.name]).filter((p) => ALL[app.name].includes(p));
    const at = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

    for (const part of parts) {
        const facts = {};
        const fact = (k, v) => { facts[k] = v; record(`k3-${part}-facts`, {[k]: v}, {merge: true}); console.log(`[${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 900)); };

        /** One browser, one person at a time. */
        async function person() {
            const {page, close} = await launch(app);
            const dialogs = [];
            page.on('dialog', async (d) => {
                dialogs.push({type: d.type(), message: d.message()});
                await d.accept().catch(() => {});
            });
            const P = {page, close, dialogs, who: 'visitor'};
            P.snap = async (label, extra = {}) => {
                const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300)}));
                record(`${part}-${label}`, {...s, ...extra, who: P.who});
                await shot(page, `${part}-${label}`).catch(() => {});
                return s;
            };
            P.as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page).catch(() => {}); P.who = user; };
            P.out = async () => { await signOut(page).catch(() => {}); P.who = 'visitor'; };
            /** A reader page as data: heading, breadcrumb, tab title, table, order of the parts, links. */
            P.front = () => page.evaluate(() => {
                const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
                const vis = (e) => e.getClientRects().length > 0;
                const main = document.querySelector('.pkp_structure_main') || document.body;
                const top = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null);
                const send = [...main.querySelectorAll('a, button')].find((a) => /Send notification/.test(a.innerText));
                const instr = [...main.querySelectorAll('p')].find((p) => /bank transfer/.test(p.innerText));
                const cs = send && getComputedStyle(send);
                return {
                    url: location.pathname + location.search,
                    title: document.title,
                    h1: [...main.querySelectorAll('h1')].map((e) => ({text: t(e.innerText), drawn: vis(e)})),
                    crumb: [...main.querySelectorAll('.cmp_breadcrumbs')].map((e) => t(e.innerText)),
                    rows: [...main.querySelectorAll('table tr')].filter(vis).map((tr) => [...tr.children].map((c) => t(c.innerText))),
                    instructions: instr ? {text: instr.innerText, html: instr.innerHTML.trim()} : null,
                    send: send ? {tag: send.tagName, cls: send.className, href: send.getAttribute('href'), background: cs.backgroundColor, border: cs.border, padding: cs.padding} : null,
                    tops: {h1: top(main.querySelector('h1')), table: top(main.querySelector('table')), instructions: top(instr), send: top(send)},
                    links: [...main.querySelectorAll('a')].filter(vis).map((a) => ({text: t(a.innerText), href: (a.getAttribute('href') || '').replace(location.origin, '')})).filter((l) => l.text).slice(0, 25),
                    siteHeader: !!document.querySelector('.pkp_structure_head'), siteFooter: !!document.querySelector('.pkp_structure_footer_wrapper'),
                    loginForm: !!document.querySelector('form#login, form.cmp_form.login'),
                    text: t(main.innerText).slice(0, 900),
                };
            }).catch((e) => ({err: flat(e.message, 200)}));
            const chained = async (fn) => {
                const chain = [];
                const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.request().method()} ${rel(r.url())}`); } catch { /* a closed frame */ } };
                page.on('response', on);
                try { await fn(); } finally { page.off('response', on); }
                return chain;
            };
            P.land = async (url, label) => {
                const chain = await chained(async () => { await page.goto(url.startsWith('http') ? url : app.url(url)).catch(() => {}); await idle(page).catch(() => {}); });
                await P.snap(label);
                return {...await P.front(), chain};
            };
            P.press = async (locator, label) => {
                if (!(await locator.count())) { await P.snap(`${label}-absent`); return {absent: true, url: rel(page.url())}; }
                await loc(page, label, locator.first());
                const chain = await chained(async () => {
                    await Promise.all([page.waitForNavigation({timeout: T}).catch(() => null), locator.first().click()]);
                    await idle(page).catch(() => {});
                });
                await P.snap(label);
                return {...await P.front(), chain};
            };
            P.send = () => page.getByRole('link', {name: NOTIFY, exact: true});
            P.cont = () => page.getByRole('link', {name: 'Continue', exact: true});
            /** The Login page in front: sign in there. */
            P.loginHere = async (user, label) => {
                const lp = new LoginPage(page);
                const chain = await chained(async () => {
                    await lp.submitCredentials(user, users.getPassword(user));
                    await page.waitForURL((u) => !u.pathname.includes('/login'), {timeout: T}).catch(() => {});
                    await idle(page).catch(() => {});
                });
                P.who = user;
                await P.snap(label);
                return {...await P.front(), chain, heading: flat(await page.locator('h1').first().innerText().catch(() => null))};
            };
            // ---------------------------------------------------------------- the workflow
            const dlg = () => page.locator('[data-cy="active-modal"], [role="dialog"]').filter({visible: true}).first();
            P.workflow = async (ctx, id, label, key) => {
                await page.goto(at(ctx, `/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`)); await idle(page);
                await page.getByRole('button', {name: 'Activity Log', exact: true}).first().waitFor({timeout: T}).catch(() => {});
                await idle(page); await sleep(500);
                const s = await P.snap(label);
                return {payments: await page.locator('.pkpWorkflow__submissionPayments > button').count(), text: flat((s.text || {}).dialog, 300)};
            };
            P.menu = async (label) => {
                const b = page.locator('.pkpWorkflow__submissionPayments > button').first();
                if (!(await b.count())) return {absent: true};
                await b.click(); await page.locator('.pkpWorkflow__submissionPayments input[type=radio]').first().waitFor({timeout: T}).catch(() => {}); await idle(page);
                const r = await page.locator('.pkpWorkflow__submissionPayments input[type=radio]').evaluateAll((els) => els.map((e) => `${(e.closest('label') || e.parentElement).innerText.trim()}${e.checked ? '*' : ''}`));
                await P.snap(label); await b.click().catch(() => {});
                return r;
            };
            P.accept = async (ctx, id, key, button, choice, label, {skipEmail = false} = {}) => {
                await P.workflow(ctx, id, `${label}-workflow`, key);
                const b = page.getByRole('button', {name: button, exact: true}).first();
                await loc(page, `workflow: "${button}"`, b);
                await b.click(); await page.waitForURL(/\/decision\//, {timeout: T}).catch(() => {}); await idle(page); await sleep(500);
                const o = {h1: flat(await page.locator('h1').first().innerText().catch(() => null))};
                const readRadios = () => page.locator('input[name="requestPayment"]').evaluateAll((els) => els.map((e) => `${(e.closest('label') || e.parentElement).innerText.trim()}${e.checked ? '*' : ''}`));
                o.arrives = await readRadios();
                if (choice) await page.getByRole('radio', {name: choice}).first().check({force: true});
                o.chosen = await readRadios();
                await P.snap(`${label}-request-payment`);
                const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
                o.steps = [];
                for (let i = 0; i < 7 && !(await rec.isVisible().catch(() => false)); i++) {
                    await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(page);
                    await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(400);
                    o.steps.push(flat(await page.locator('h1').first().innerText().catch(() => null)));
                    const skip = page.getByRole('button', {name: 'Skip this email', exact: true}).first();
                    if (skipEmail && await skip.isVisible().catch(() => false)) { await skip.click(); await idle(page); await sleep(400); o.skipped = (o.skipped || 0) + 1; }
                }
                if (await rec.isVisible().catch(() => false)) {
                    const w = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).then((r) => r.status()).catch(() => null);
                    await rec.click(); o.status = await w; await idle(page); await sleep(600);
                }
                const s = await P.snap(`${label}-recorded`);
                o.after = flat((s.text || {}).dialog, 300); o.notices = s.notices;
                return o;
            };
            // ---------------------------------------------------------------- the Tasks panel
            const win = () => page.locator('[role="dialog"]:visible').last();
            P.tasks = async (ctx, label) => {
                await page.goto(at(ctx, '/dashboard/mySubmissions')); await idle(page);
                let bell = page.getByRole('button', {name: /^Tasks/}).first();
                if (!(await bell.count())) { await page.goto(at(ctx, '/dashboard/editorial')); await idle(page); bell = page.getByRole('button', {name: /^Tasks/}).first(); }
                const bellText = flat(await bell.innerText({timeout: T}).catch(() => null));
                await bell.click(); await idle(page); await sleep(900); await idle(page);
                const rows = (await win().locator('tr.gridRow').allInnerTexts().catch(() => [])).map((r) => flat(r));
                await P.snap(label);
                return {bell: bellText, rows};
            };
            P.feeTask = () => win().locator('tr.gridRow').filter({hasText: /publication fee/i}).first();
            P.deleteTask = async (ctx, label) => {
                const o = {before: (await P.tasks(ctx, `${label}-tasks`)).rows};
                const row = P.feeTask();
                if (!(await row.count())) return {...o, noRow: true};
                await row.locator('input[type=checkbox]').first().check();
                const del = win().locator('a, button').filter({hasText: /^\s*Delete\s*$/}).first();
                await loc(page, 'Tasks panel: "Delete"', del);
                const n = dialogs.length;
                await del.click(); await idle(page); await sleep(1500);
                o.dialogs = dialogs.slice(n);
                o.rightAfter = (await win().locator('tr.gridRow').allInnerTexts().catch(() => [])).map((r) => flat(r));
                await P.snap(`${label}-deleted`);
                o.reopened = (await P.tasks(ctx, `${label}-reopened`)).rows;
                return o;
            };
            // ---------------------------------------------------------------- settings
            const pay = () => page.locator('#payments');
            P.settings = async (ctx, label, fn) => {
                await page.goto(at(ctx, '/management/settings/distribution')); await idle(page);
                await page.locator('#payments-button').click(); await pay().locator('input[name=paymentsEnabled]').waitFor({timeout: T}); await idle(page);
                await fn(pay());
                const w = page.waitForResponse((r) => /\/_payments/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).then((r) => r.status()).catch(() => null);
                await pay().getByRole('button', {name: 'Save', exact: true}).click();
                const status = await w;
                const saved = await pay().locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
                await P.snap(label);
                return {status, saved};
            };
            P.fee = async (ctx, label, name, value) => {
                await page.goto(at(ctx, '/payments')); await idle(page);
                await page.locator('#subscriptionsTabs').getByRole('tab', {name: 'Payment Types', exact: true}).or(page.locator('#subscriptionsTabs a[name="paymentTypes"]')).first().click(); await idle(page);
                const box = page.locator(`#paymentTypesForm input[name="${name}"]`);
                await box.waitFor({timeout: T}); await box.fill(String(value)); await box.blur();
                const w = page.waitForResponse((r) => /savePaymentTypes/.test(r.url()), {timeout: T}).then((r) => r.status()).catch(() => null);
                await page.locator('#paymentTypesForm').getByRole('button', {name: 'Save', exact: true}).click();
                const status = await w; await idle(page); await P.snap(label);
                return status;
            };
            P.list = async (ctx, label) => {
                await page.goto(at(ctx, '/payments')); await idle(page);
                await page.locator('#subscriptionsTabs a[name="payments"]').click(); await idle(page); await sleep(800); await idle(page);
                const t = flat(await page.locator('#subscriptionsTabs .ui-tabs-panel:visible, #subscriptionsTabs [role="tabpanel"]:visible').last().innerText().catch(() => null), 600);
                await P.snap(label);
                return t;
            };
            /** "Schedule For Publication", an issue chosen, "Save": the window that follows. */
            P.publishWindow = async (ctx, id, label) => {
                await P.workflow(ctx, id, `${label}-workflow`, 'publication_titleAbstract');
                const b = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Schedule For Publication', exact: true}).first();
                if (!(await b.count())) return {noButton: true};
                await b.click(); await idle(page); await sleep(1000);
                const w = page.locator('[role="dialog"]:visible').last();
                const sel = w.locator('select[name="issueId"]');
                if (await sel.count()) {
                    const v = await sel.locator('option').filter({hasText: 'Vol. 1 No. 1'}).first().getAttribute('value');
                    await sel.selectOption(v); await P.snap(`${label}-issue`);
                    await w.getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(2000); await idle(page);
                }
                const last = page.locator('[role="dialog"]:visible').last();
                const o = {text: flat(await last.innerText().catch(() => null), 900), buttons: (await last.getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x)).filter(Boolean)};
                await P.snap(`${label}-window`);
                return o;
            };
            return P;
        }

        // -------------------------------------------------------------------- mail
        const box = (u) => `${u}@mail.test`;
        const count = (to, subject) => app.mail.count({to, subject}).catch((e) => flat(e.message, 100));
        async function mail(to, subject, contains, timeoutMs = 25_000) {
            try {
                const m = await app.mail.find({to, subject, ...(contains ? {contains} : {}), timeoutMs});
                const f = await app.mail.fullMessage(m.ID);
                return {
                    from: `${m.From.Name} <${m.From.Address}>`, to: (m.To || []).map((x) => `${x.Name} <${x.Address}>`), cc: (m.Cc || []).length, replyTo: (f.ReplyTo || []).map((x) => x.Address), subject: m.Subject, text: flat(f.Text, 2500),
                    links: [...(f.HTML || '').matchAll(/<a\b[^>]*href=(["'])([^"']+)\1[^>]*>([\s\S]*?)<\/a>/gi)].map((x) => ({text: x[3].replace(/<[^>]+>/g, '').trim(), href: x[2].replace(/&amp;/g, '&')})),
                };
            } catch (e) { return {error: flat(e.message, 200), links: []}; }
        }
        const payLink = (m) => (m.links.find((l) => /payment\/pay\//.test(l.href)) || {}).href || null;
        /** The mailbox count once it stops growing. */
        async function settledCount(to, subject, atLeast) {
            for (let i = 0; i < 30 && (await count(to, subject)) < atLeast; i++) await sleep(500);
            await sleep(3000);
            return count(to, subject);
        }

        // -------------------------------------------------------------------- seeds
        const U = (t, k, role, g, f) => ({username: `${t}${k}`, roles: [role], givenName: g, familyName: f});
        const manual = (more = {}) => ({currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: INSTR, ...more});
        async function journal(name, payments, more = {}, extraUsers = []) {
            const t = tag(`u52cc${name}`);
            const r = await app.api.createContext({
                tag: t, context: {name: `U52 ${name} ${t}`, acronym: 'KCC', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`},
                users: [U(t, 'mg', 'manager', 'Maya', 'Manager'), U(t, 'se', 'sectionEditor', 'Sena', 'Section'), U(t, 'au', 'author', 'Alex', 'Author'), U(t, 'rd', 'reader', 'Rosa', 'Reader'), ...extraUsers.map((x) => U(t, ...x))],
                ...(payments ? {payments} : {}), ...more,
            });
            return {t, r, pc: `${t}pc@mail.test`, u: (k) => `${t}${k}`};
        }
        const submission = (J, key, body = {}) => app.api.createSubmission({
            tag: `${J.t}${key}`, context: J.t, submitter: J.u('au'), title: `Tidal ${key} ${J.t}`, participants: [{username: J.u('se'), role: 'sectionEditor'}, ...(body.more || [])],
            ...Object.fromEntries(Object.entries(body).filter(([k]) => k !== 'more')),
        });
        async function step(name, fn) {
            try { const v = await fn(); if (v !== undefined) fact(name, v); return v; } catch (e) { fact(`${name}.FAILED`, flat(e.stack || e.message, 900)); return null; }
        }

        const people = [];
        const someone = async () => { const p = await person(); people.push(p); return p; };
        try {
            // ================================================================ req
            if (part === 'req') {
                const J = await journal('req', manual({publicationFee: 50}), {}, [['ed', 'editor', 'Edda', 'Editor'], ['ge', 'guestEditor', 'Gia', 'Guest'], ['ce', 'copyeditor', 'Cora', 'Copy'], ['co', 'author', 'Bea', 'Coauthor'], ['rv', 'externalReviewer', 'Rolf', 'Reviewer'], ['sm', 'subscriptionManager', 'Suse', 'Subs']]);
                const A = await submission(J, 'a', {more: [{username: J.u('co'), role: 'author'}, {username: J.u('ge'), role: 'guestEditor'}, {username: J.u('ce'), role: 'copyeditor'}]});
                const W = await submission(J, 'w', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]});
                const E = await submission(J, 'e');
                const ed = await someone();
                const au = await someone();
                await ed.as(J.u('se'), J.t);
                await step('a contributor with no account added', async () => {
                    const wf = new WorkflowPage(ed.page, J.t); await wf.gotoEditorial(A.submissionId);
                    await wf.addContributor({givenName: 'Nora', familyName: 'Notassigned', email: `${J.t}no@mail.test`});
                    await ed.snap('contributor-added'); return 'added';
                });
                await step('editor before', async () => { await ed.workflow(J.t, A.submissionId, 'before-workflow', 'workflow_1'); return ed.menu('before-menu'); });
                await step('request', () => ed.accept(J.t, A.submissionId, 'workflow_1', 'Accept and Skip Review', null, 'request'));
                const m = await mail(box(J.u('au')), REQUEST_MAIL, `Tidal a ${J.t}`);
                fact('mail to the Author', m);
                fact('mail to the co-author', await mail(box(J.u('co')), REQUEST_MAIL));
                await sleep(3000);
                const c = {};
                for (const k of ['au', 'co', 'no', 'se', 'ge', 'ce', 'mg', 'ed', 'pc']) c[k] = await count(`${J.t}${k}@mail.test`, REQUEST_MAIL);
                fact('mail counts', c);
                await step('editor after', async () => {
                    const o = await ed.workflow(J.t, A.submissionId, 'after-workflow'); o.menu = await ed.menu('after-menu');
                    await ed.page.getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await idle(ed.page); await sleep(1500); await idle(ed.page);
                    o.log = (await ed.page.locator('[role="dialog"]:visible').last().locator('tr').allInnerTexts()).map((x) => flat(x, 200)).filter(Boolean); await ed.snap('after-activity-log');
                    o.tasks = await ed.tasks(J.t, 'after-editor-tasks');
                    return o;
                });
                const link = payLink(m);
                // signed out: the email's link, Login, the page
                await step('link signed out', () => au.land(link, 'link-visitor'));
                await step('signed in there', () => au.loginHere(J.u('au'), 'link-signed-in'));
                await step('notify', () => au.press(au.send(), 'notify'));
                fact('notification', await mail(J.pc, MANUAL_MAIL));
                fact('count after one press', await settledCount(J.pc, MANUAL_MAIL, 1));
                await step('notify page reloaded', async () => { await au.page.reload(); await idle(au.page); await au.snap('notify-reloaded'); return {...await au.front(), count: await settledCount(J.pc, MANUAL_MAIL, 2)}; });
                await step('back and pressed again', async () => {
                    await au.page.goBack(); await idle(au.page); await au.snap('notify-back');
                    const before = await count(J.pc, MANUAL_MAIL); const f = await au.front(); const again = await au.press(au.send(), 'notify-again');
                    return {backOn: [f.url, f.h1], h1: again.h1, before, after: await settledCount(J.pc, MANUAL_MAIL, before + 1)};
                });
                await step('continue', async () => { const f = await au.press(au.cont(), 'continue'); await sleep(1500); const s = await au.snap('continue-settled'); return {url: rel(au.page.url()), chain: f.chain, window: flat((s.text || {}).dialog, 300)}; });
                await step('browser Back from "Continue"', async () => {
                    const before = await count(J.pc, MANUAL_MAIL); const hops = [];
                    for (let i = 0; i < 4 && !/\/notify\//.test(au.page.url()); i++) { await au.page.goBack().catch(() => {}); await idle(au.page).catch(() => {}); hops.push(rel(au.page.url())); }
                    await au.snap('continue-back'); return {hops, before, after: await settledCount(J.pc, MANUAL_MAIL, before + 1)};
                });
                await step('author task pressed', async () => {
                    const o = await au.tasks(J.t, 'author-tasks');
                    const f = await au.press(au.feeTask().locator('a').first(), 'author-task-pressed'); return {...o, url: f.url, h1: f.h1, rows2: f.rows};
                });
                await step('co-author task pressed', async () => {
                    await au.as(J.u('co'), J.t); const o = await au.tasks(J.t, 'coauthor-tasks');
                    const f = await au.press(au.feeTask().locator('a').first(), 'coauthor-task-pressed'); return {...o, url: f.url, h1: f.h1, rows2: f.rows};
                });
                await step('editor after the notifications', async () => { await ed.workflow(J.t, A.submissionId, 'notified-workflow'); return ed.menu('notified-menu'); });
                await step('list after the notifications', async () => { await ed.as(J.u('mg'), J.t); return ed.list(J.t, 'notified-list'); });
                // "Waive", the email skipped, as the Journal Manager from External Review
                await step('waive', () => ed.accept(J.t, W.submissionId, `workflow_3_${(W.reviewRounds[0] || {}).id}`, 'Accept Submission', 'Waive', 'waive', {skipEmail: true}));
                const mw = await mail(box(J.u('au')), REQUEST_MAIL, `Tidal w ${J.t}`);
                fact('waive mail', mw);
                await step('waive menu', async () => { await ed.workflow(J.t, W.submissionId, 'waive-after'); return ed.menu('waive-menu'); });
                // another fee and currency
                fact('fee changed', await ed.fee(J.t, 'fee-changed', 'publicationFee', '1234.5'));
                fact('currency changed', await ed.settings(J.t, 'currency-changed', (p) => p.locator('select[name=currency]').selectOption('EUR')));
                await step('second request', () => ed.accept(J.t, E.submissionId, 'workflow_1', 'Accept and Skip Review', null, 'second'));
                const me = await mail(box(J.u('au')), REQUEST_MAIL, `Tidal e ${J.t}`);
                await au.as(J.u('au'), J.t);
                await step('author tasks, three requests', () => au.tasks(J.t, 'author-tasks-three'));
                await step('second page', () => au.land(payLink(me), 'second-page'));
                await step('second notify', async () => { const b = await count(J.pc, MANUAL_MAIL); const f = await au.press(au.send(), 'second-notify'); await settledCount(J.pc, MANUAL_MAIL, b + 1); return {h1: f.h1, mail: await mail(J.pc, MANUAL_MAIL, '1234.5')}; });
                await step('first page after the change', () => au.land(link, 'first-page-after-change'));
                await step('waive page', () => au.land(payLink(mw), 'waive-page'));
                // the task deleted
                await step('task deleted', async () => { const o = await au.deleteTask(J.t, 'delete'); const f = await au.land(link, 'delete-link-after'); return {...o, link: [f.url, f.h1, f.chain]}; });
                await step('tasks after a reload', async () => { await au.page.reload(); await idle(au.page); return (await au.tasks(J.t, 'delete-tasks-later')).rows; });
                // the addresses naming no request
                for (const k of ['au', 'co', 'rd', 'rv', 'ce', 'se', 'ge', 'ed', 'mg', 'sm', 'admin']) {
                    await step(`no request, ${k}`, async () => {
                        await au.as(k === 'admin' ? 'admin' : J.u(k), J.t);
                        const f = await au.land(at(J.t, '/payment/pay/999999'), `none-${k}`); return {h1: f.h1, crumb: f.crumb, title: f.title, text: f.text, chain: f.chain};
                    });
                }
                await step('no number', async () => { const f = await au.land(at(J.t, '/payment/pay'), 'none-no-number'); return {h1: f.h1, text: f.text, chain: f.chain}; });
                await step('no request, visitor', async () => { await au.out(); const f = await au.land(at(J.t, '/payment/pay/999999'), 'none-visitor'); return {url: f.url, h1: f.h1, chain: f.chain}; });
            }

            // ================================================================ tpl
            if (part === 'tpl') {
                const J = await journal('tpl', manual({publicationFee: 50}));
                const A = await submission(J, 'a');
                const B = await submission(J, 'b');
                const p = await someone();
                const page = p.page;
                await p.as(J.u('se'), J.t);
                await step('default request', async () => (await p.accept(J.t, A.submissionId, 'workflow_1', 'Accept and Skip Review', null, 'default')).status);
                fact('default mail', await mail(box(J.u('au')), REQUEST_MAIL, `Tidal a ${J.t}`));
                await p.as(J.u('mg'), J.t);
                await step('Manage Emails', async () => {
                    await page.goto(at(J.t, '/management/settings/workflow')); await idle(page);
                    await page.goto(at(J.t, '/management/settings/manageEmails')); await idle(page);
                    const edit = page.locator('main').getByRole('button', {name: /^Edit /});
                    await edit.first().waitFor({timeout: T});
                    const names = async () => (await edit.evaluateAll((els) => els.map((b) => b.textContent.replace(/\s+/g, ' ').trim()))).filter((x) => /pay|manual|fee/i.test(x));
                    const o = {rows: await edit.count(), aboutPayment: await names()};
                    await p.snap('manage-emails');
                    const search = page.locator('main').getByRole('searchbox').or(page.locator('main input[type="search"]')).first();
                    if (await search.count()) { await search.fill('manual'); await idle(page); await sleep(1200); o.searchManual = await edit.evaluateAll((els) => els.map((b) => b.textContent.replace(/\s+/g, ' ').trim())); await p.snap('manage-emails-manual'); await search.fill(''); await sleep(1200); await idle(page); }
                    return o;
                });
                await step('edited', async () => {
                    await page.locator('main').getByRole('button', {name: 'Edit Payment Request', exact: true}).click(); await idle(page); await sleep(1200);
                    const ed = page.getByRole('dialog', {name: 'Edit Template'}).last();
                    await ed.waitFor({timeout: T});
                    await page.waitForFunction(() => window.tinymce && window.tinymce.get('editEmailTemplate-body-control-en') && window.tinymce.get('editEmailTemplate-body-control-en').initialized, null, {timeout: T});
                    const o = {subject: await ed.locator('input[name="subject-en"]').inputValue()};
                    await p.snap('edit-template');
                    await ed.locator('input[name="subject-en"]').fill('Your fee, please');
                    const body = page.frameLocator('#editEmailTemplate-body-control-en_ifr').locator('body');
                    await body.click(); await page.keyboard.press('Control+End'); await page.keyboard.type(' Added by the manager.');
                    const w = page.waitForResponse((x) => /api\/v1\/emailTemplates/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).then((x) => x.status()).catch(() => null);
                    await ed.getByRole('button', {name: 'Save', exact: true}).click(); o.status = await w; await sleep(1500); await idle(page); await p.snap('edit-template-saved');
                    return o;
                });
                await p.as(J.u('se'), J.t);
                await step('edited request', async () => (await p.accept(J.t, B.submissionId, 'workflow_1', 'Accept and Skip Review', null, 'edited')).status);
                fact('edited mail', await mail(box(J.u('au')), 'Your fee, please'));
                fact('old subject count', await count(box(J.u('au')), REQUEST_MAIL));
            }

            // ================================================================ off
            if (part === 'off') {
                const J = await journal('off', manual({publicationFee: 50}), {issues: [{volume: 1, number: 1, year: 2026, published: true}]});
                const A = await submission(J, 'a');
                const X = await submission(J, 'x', {decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', file: 'article.pdf'}]});
                const mg = await someone();
                const au = await someone();
                await mg.as(J.u('se'), J.t);
                await step('request', async () => (await mg.accept(J.t, A.submissionId, 'workflow_1', 'Accept and Skip Review', null, 'request')).status);
                const link = payLink(await mail(box(J.u('au')), REQUEST_MAIL));
                await mg.as(J.u('mg'), J.t);
                await step('publish window, payments on', () => mg.publishWindow(J.t, X.submissionId, 'publish-on'));
                await au.as(J.u('au'), J.t);
                await step('page open', () => au.land(link, 'page-open'));
                // the instructions emptied while the page is open
                fact('instructions emptied', await mg.settings(J.t, 'emptied', (p) => p.locator('textarea[name=manualInstructions]').fill('')));
                await step('open page: notify', () => au.press(au.send(), 'emptied-notify'));
                fact('count after it', await count(J.pc, MANUAL_MAIL));
                await step('emptied: email link', () => au.land(link, 'emptied-link'));
                await step('emptied: task', async () => { const o = await au.tasks(J.t, 'emptied-tasks'); const f = await au.press(au.feeTask().locator('a').first(), 'emptied-task-pressed'); return {rows: o.rows, url: f.url, text: f.text, chain: f.chain}; });
                await step('emptied: workflow', async () => ({payments: (await mg.workflow(J.t, A.submissionId, 'emptied-workflow')).payments}));
                await step('emptied: link signed out', async () => { const v = await someone(); const f = await v.land(link, 'emptied-visitor'); return {url: f.url, h1: f.h1, chain: f.chain}; });
                // "Enable" unticked, the method set up
                fact('refilled', await mg.settings(J.t, 'refilled', (p) => p.locator('textarea[name=manualInstructions]').fill(INSTR)));
                fact('unticked', await mg.settings(J.t, 'unticked', (p) => p.locator('input[name=paymentsEnabled]').uncheck()));
                await step('unticked: workflow', async () => ({payments: (await mg.workflow(J.t, A.submissionId, 'unticked-workflow')).payments}));
                await step('unticked: link', () => au.land(link, 'unticked-link'));
                await step('unticked: task', async () => { const o = await au.tasks(J.t, 'unticked-tasks'); const f = await au.press(au.feeTask().locator('a').first(), 'unticked-task-pressed'); return {rows: o.rows, url: f.url, h1: f.h1, rows2: f.rows}; });
                await step('unticked: notify', async () => { const b = await count(J.pc, MANUAL_MAIL); const f = await au.press(au.send(), 'unticked-notify'); return {h1: f.h1, text: f.text, before: b, after: await settledCount(J.pc, MANUAL_MAIL, b + 1), mail: await mail(J.pc, MANUAL_MAIL)}; });
                await step('unticked: publish window', () => mg.publishWindow(J.t, X.submissionId, 'publish-off'));
                await step('unticked: task deleted', async () => { const o = await au.deleteTask(J.t, 'unticked-delete'); const f = await au.land(link, 'unticked-delete-link'); return {...o, link: [f.url, f.h1]}; });
            }

            // ================================================================ ppoff
            if (part === 'ppoff') {
                const J = await journal('ppo', {currency: 'USD', paymentPluginName: 'PaypalPayment', publicationFee: 50});
                const A = await submission(J, 'a');
                const mg = await someone();
                const au = await someone();
                await mg.as(J.u('mg'), J.t);
                fact('account typed', await mg.settings(J.t, 'account', async (p) => { await p.locator('input[name=accountName]').fill('test'); await p.locator('input[name=clientId]').fill('x'); await p.locator('input[name=secret]').fill('x'); }));
                await mg.as(J.u('se'), J.t);
                await step('request', async () => { const o = await mg.accept(J.t, A.submissionId, 'workflow_1', 'Accept and Skip Review', null, 'request'); return {h1: o.h1, arrives: o.arrives, status: o.status}; });
                const link = payLink(await mail(box(J.u('au')), REQUEST_MAIL));
                await au.as(J.u('au'), J.t);
                await step('on: link', () => au.land(link, 'on-link'));
                await mg.as(J.u('mg'), J.t);
                fact('unticked', await mg.settings(J.t, 'unticked', (p) => p.locator('input[name=paymentsEnabled]').uncheck()));
                await step('unticked: link', () => au.land(link, 'unticked-link'));
                fact('ticked, account emptied', await mg.settings(J.t, 'emptied', async (p) => { await p.locator('input[name=paymentsEnabled]').check(); await sleep(300); await p.locator('input[name=accountName]').fill(''); }));
                await step('emptied: link', () => au.land(link, 'emptied-link'));
                await step('emptied: task', async () => { const o = await au.tasks(J.t, 'emptied-tasks'); const f = await au.press(au.feeTask().locator('a').first(), 'emptied-task-pressed'); return {rows: o.rows, url: f.url, text: f.text, chain: f.chain}; });
            }

            // ================================================================ pp
            if (part === 'pp') {
                const J = await journal('pp', {currency: 'USD', paymentPluginName: 'PaypalPayment'}, {publishingMode: 'subscription', issues: [{volume: 1, number: 1, year: 2026, published: true}]});
                const R = await submission(J, 'r', {published: true, issue: {volume: 1, number: 1, year: 2026}, galleys: [{label: 'PDF', file: 'article.pdf'}]});
                const A = await submission(J, 'a');
                const mg = await someone();
                const au = await someone();
                const rd = await someone();
                await mg.as(J.u('mg'), J.t);
                fact('fees', [await mg.fee(J.t, 'fee-apc', 'publicationFee', '50'), await mg.fee(J.t, 'fee-article', 'purchaseArticleFee', '5')]);
                fact('set up', await mg.settings(J.t, 'settings', async (p) => { await p.locator('input[name=accountName]').fill('test'); await p.locator('input[name=clientId]').fill('x'); await p.locator('input[name=secret]').fill('x'); }));
                await mg.as(J.u('se'), J.t);
                await step('request', async () => { const o = await mg.accept(J.t, A.submissionId, 'workflow_1', 'Accept and Skip Review', null, 'request'); return {h1: o.h1, arrives: o.arrives, status: o.status}; });
                const link = payLink(await mail(box(J.u('au')), REQUEST_MAIL));
                await au.as(J.u('au'), J.t);
                await rd.as(J.u('rd'), J.t);
                await mg.as(J.u('mg'), J.t);
                const round = async (label) => {
                    await step(`${label}: task`, async () => { await au.tasks(J.t, `${label}-tasks`); return au.press(au.feeTask().locator('a').first(), `${label}-task-pressed`); });
                    await step(`${label}: article`, async () => { await rd.land(at(J.t, `/article/view/${R.submissionId}`), `${label}-article`); return rd.press(rd.page.locator('a.obj_galley_link').first(), `${label}-galley-pressed`); });
                };
                await round('test-off');
                fact('test mode ticked', await mg.settings(J.t, 'test-mode', async (p) => { await p.getByRole('group', {name: 'Test Mode', exact: true}).getByRole('checkbox').check(); }));
                await round('test-on');
                fact('client emptied', await mg.settings(J.t, 'client-emptied', async (p) => { await p.locator('input[name=clientId]').fill(''); await p.locator('input[name=secret]').fill(''); }));
                await round('no-client');
                await step('control: no request', () => au.land(at(J.t, '/payment/pay/999999'), 'control-no-request'));
                await step('the method\'s address with no request', () => au.land(at(J.t, '/payment/plugin/PaypalPayment'), 'method-address'));
                await step('link signed out', async () => { await rd.out(); const f = await rd.land(link, 'visitor-link'); return {url: f.url, h1: f.h1, chain: f.chain}; });
                fact('back to manual', await mg.settings(J.t, 'manual', async (p) => { await p.locator('select[name=paymentPluginName]').selectOption('ManualPayment'); await sleep(300); await p.locator('textarea[name=manualInstructions]').fill('Pay by <b>bank transfer</b> to 123 & 456.\n\nSee https://bank.example.org'); }));
                await step('manual again', () => au.land(link, 'manual-again'));
            }

            // ================================================================ sub
            if (part === 'sub') {
                const subs = (t) => ({
                    publishingMode: 'subscription', subscriptionName: 'Subscriptions Desk', subscriptionEmail: `${t}@mail.test`, subscriptionMailingAddress: '1 Desk Road',
                    subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}, {name: 'Gratis', cost: 0, currency: 'USD', duration: 12}],
                });
                const desk = tag('u52ccdesk');
                const J = await journal('sub', manual({purchaseArticleFee: 5, purchaseIssueFee: 7, membershipFee: 20}), {...subs(desk), issues: [{volume: 1, number: 1, year: 2026, published: true}]},
                    [['ry', 'reader', 'Rae', 'Yearly'], ['rg', 'reader', 'Gil', 'Gratis'], ['rn', 'reader', 'Ren', 'Renewer'], ['ra', 'reader', 'Ria', 'Article'], ['ri', 'reader', 'Ivo', 'Issue'], ['rm', 'reader', 'Mo', 'Member']]);
                const R = await submission(J, 'r', {published: true, issue: {volume: 1, number: 1, year: 2026}, galleys: [{label: 'PDF', file: 'article.pdf'}]});
                const p = await someone();
                const page = p.page;
                /** The payment page in front: read it, press the button, read the email, press "Continue". */
                const walk = async (label, first, needle) => {
                    const b = await count(J.pc, MANUAL_MAIL);
                    const n = await p.press(p.send(), `${label}-notify`);
                    const o = {url: first.url, h1: first.h1, title: first.title, rows: first.rows, tops: first.tops, chain: first.chain, notify: n.h1, sent: await settledCount(J.pc, MANUAL_MAIL, b + 1) - b};
                    const m = await mail(J.pc, MANUAL_MAIL, needle, 8000); o.mail = {from: m.from, to: m.to, text: m.text, error: m.error};
                    const c = await p.press(p.cont(), `${label}-continue`); o.cont = {absent: c.absent, url: c.url, h1: c.h1, chain: c.chain, text: flat(c.text, 200)};
                    return o;
                };
                const buy = async (ctx, user, type, label) => {
                    await p.as(user, ctx);
                    await p.land(at(ctx, '/user/purchaseSubscription/individual'), `${label}-form`);
                    const sel = page.locator('form#subscriptionForm select[name="typeId"]');
                    if (await sel.count()) { const v = await sel.locator('option').filter({hasText: type}).first().getAttribute('value'); await sel.selectOption(v); }
                    return p.press(page.locator('form#subscriptionForm button.submit, form#subscriptionForm button[type=submit]').first(), `${label}-page`);
                };
                await step('bought', async () => walk('bought', await buy(J.t, J.u('ry'), 'Yearly', 'bought'), 'Yearly'));
                await step('bought at 0', async () => walk('gratis', await buy(J.t, J.u('rg'), 'Gratis', 'gratis'), 'Gratis'));
                await step('article', async () => { await p.as(J.u('ra'), J.t); await p.land(at(J.t, `/article/view/${R.submissionId}`), 'article-landing'); return walk('article', await p.press(page.locator('a.obj_galley_link').first(), 'article-page'), 'Purchase Article'); });
                await step('issue galley made', async () => {
                    await p.as(J.u('mg'), J.t);
                    await page.goto(at(J.t, '/manageIssues')); await idle(page);
                    await page.getByRole('tab', {name: 'Back Issues', exact: true}).click(); await idle(page);
                    await page.getByRole('tabpanel', {name: 'Back Issues'}).getByRole('link', {name: 'Vol. 1 No. 1 (2026)', exact: true}).click();
                    const d = page.getByRole('dialog', {name: /^Issue Management/}); await d.waitFor({timeout: T}); await idle(page);
                    await d.getByRole('tab', {name: 'Issue Galleys', exact: true}).click(); await idle(page); await sleep(600);
                    await d.getByRole('tabpanel', {name: 'Issue Galleys'}).getByRole('link', {name: 'Create Issue Galley', exact: true}).click();
                    const g = page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="label"]')}).last(); await g.waitFor({timeout: T}); await idle(page); await sleep(500);
                    const up = page.waitForResponse((r) => /issue-galley-grid\/upload/.test(r.url()), {timeout: T}); await g.locator('input[type="file"]').setInputFiles(PDF); await up; await idle(page); await sleep(500);
                    await g.locator('input[name="label"]').fill('Full Issue PDF');
                    const sv = page.waitForResponse((r) => /issue-galley-grid\/update/.test(r.url()), {timeout: T}); await g.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await sv).status(); await idle(page); await sleep(800);
                    return st;
                });
                await step('issue', async () => { await p.as(J.u('ri'), J.t); await p.land(at(J.t, '/issue/current'), 'issue-landing'); return walk('issue', await p.press(page.locator('a').filter({hasText: 'Full Issue PDF'}).first(), 'issue-page'), 'Purchase Issue'); });
                await step('membership', async () => { await p.as(J.u('rm'), J.t); return walk('membership', await p.land(at(J.t, '/user/payMembership'), 'membership-page'), 'Membership'); });
                await step('article bought from Login', async () => { await p.out(); await p.land(at(J.t, `/article/view/${R.submissionId}`), 'login-article'); const l = await p.press(page.locator('a.obj_galley_link').first(), 'login-pressed'); const f = await p.loginHere(J.u('rd'), 'login-signed-in'); return {login: [l.url, l.text], landed: f.url, h1: f.h1, rows: f.rows}; });
                fact('desk count', (await app.mail._search({to: `${desk}@mail.test`}).catch(() => ({messages: []}))).messages.length);
                // a journal with no current issue and no membership fee, with a subscription to renew
                const t2 = tag('u52ccnois');
                await app.api.createContext({tag: t2, context: {name: `U52 no issue ${t2}`, acronym: 'KNI', contactName: 'Pat Principal', contactEmail: `${t2}pc@mail.test`}, users: [U(t2, 'rd', 'reader', 'Rosa', 'Reader'), U(t2, 'rn', 'reader', 'Ren', 'Renewer')],
                    payments: manual(), ...subs(desk), subscriptions: [{user: `${t2}rn`, type: 'Yearly'}]});
                await step('no current issue', async () => { const f = await buy(t2, `${t2}rd`, 'Yearly', 'noissue'); await p.press(p.send(), 'noissue-notify'); const c = await p.press(p.cont(), 'noissue-continue'); return {rows: f.rows, cont: {url: c.url, h1: c.h1, text: c.text, chain: c.chain}}; });
                await step('renewed', async () => {
                    await p.as(`${t2}rn`, t2); await p.land(at(t2, '/user/subscriptions'), 'renew-my-subscriptions');
                    const f = await p.press(page.getByRole('link', {name: 'Renew', exact: true}), 'renew-page'); const n = await p.press(p.send(), 'renew-notify');
                    const m = await mail(`${t2}pc@mail.test`, MANUAL_MAIL, `${t2}rn`); const c = await p.press(p.cont(), 'renew-continue');
                    return {rows: f.rows, h1: f.h1, notify: n.h1, mail: {from: m.from, to: m.to, text: m.text}, cont: {url: c.url, h1: c.h1}};
                });
                await step('membership with no fee', async () => { const f = await p.land(at(t2, '/user/payMembership'), 'membership-nofee'); return {h1: f.h1, rows: f.rows, text: f.text, chain: f.chain}; });
                fact('desk count at the end', (await app.mail._search({to: `${desk}@mail.test`}).catch(() => ({messages: []}))).messages.length);
            }

            // ================================================================ mem
            if (part === 'mem') {
                const p = await someone();
                const page = p.page;
                const visit = async (ctx, label) => { const f = await p.land(at(ctx, '/user/payMembership'), label); return {url: f.url, h1: f.h1, rows: f.rows, text: f.text, chain: f.chain}; };
                const N = await journal('new', null);
                await p.as(N.u('rd'), N.t);
                await step('seeded, never set up', () => visit(N.t, 'never-seeded'));
                const J = await journal('mem', manual({membershipFee: 20}));
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                await p.as(J.u('rd'), J.t);
                await step('set up', () => visit(J.t, 'setup'));
                await step('signed in with no role in the journal', async () => { await p.as(N.u('rd'), N.t); const f = await p.land(at(J.t, '/payment/pay/999999'), 'no-role'); await p.as(J.u('rd'), J.t); return {url: f.url, h1: f.h1, text: f.text, chain: f.chain}; });
                fact('unticked', await mg.settings(J.t, 'unticked-settings', (x) => x.locator('input[name=paymentsEnabled]').uncheck()));
                await step('unticked: membership', () => visit(J.t, 'unticked'));
                await step('unticked: again as the Journal Manager', async () => { await mg.land(at(J.t, '/user/payMembership'), 'unticked-manager'); const f = await mg.front(); return {h1: f.h1, rows: f.rows, text: f.text}; });
                fact('ticked, emptied', await mg.settings(J.t, 'emptied-settings', async (x) => { await x.locator('input[name=paymentsEnabled]').check(); await sleep(300); await x.locator('textarea[name=manualInstructions]').fill(''); }));
                await step('emptied: membership', () => visit(J.t, 'emptied'));
                await step('made on Create Journal', async () => {
                    const c = tag('u52ccmade');
                    await p.as('admin');
                    await page.goto(at('index', '/en/admin/contexts')); await idle(page);
                    await page.getByRole('link', {name: 'Create Journal', exact: true}).click();
                    await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
                    const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
                    await f.locator('[id^="context-name-control"]').first().fill(`U52 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
                    await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                    await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
                    const en = f.locator('input[name="enabled"]'); if (await en.count()) await en.check();
                    const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await sleep(2000); await idle(page);
                    return {status: st, visit: await visit(c, 'made')};
                });
            }

            // ================================================================ omp
            if (part === 'omp' || part === 'omppp') {
                const t = tag(`u52cc${part}`);
                const pc = `${t}pc@mail.test`;
                await app.api.createContext({tag: t, context: {name: `U52 ${part} ${t}`, contactName: 'Pat Principal', contactEmail: pc},
                    users: [U(t, 'mg', 'manager', 'Kim', 'Manager'), U(t, 'au', 'author', 'Ada', 'Author'), U(t, 'rd', 'reader', 'Rae', 'Reader')],
                    payments: part === 'omp' ? manual() : {currency: 'USD', paymentPluginName: 'PaypalPayment'}});
                const book = await app.api.createSubmission({tag: `${t}b`, context: t, submitter: `${t}au`, title: `Tidal book ${t}`, published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript', price: '25'}]});
                const p = await someone();
                const mg = await someone();
                await mg.as(`${t}mg`, t);
                const bookUrl = at(t, `/catalog/book/${book.submissionId}`);
                const purchase = () => p.page.locator('a').filter({hasText: /Purchase/}).first();
                if (part === 'omp') {
                    for (const k of ['rd', 'mg']) {
                        await step(`purchase from Login, ${k}`, async () => {
                            await p.out(); await p.land(bookUrl, `${k}-book-visitor`);
                            const l = await p.press(purchase(), `${k}-purchase-visitor`); const s = await p.loginHere(`${t}${k}`, `${k}-signed-in`);
                            await p.land(bookUrl, `${k}-book-again`); const a = await p.press(purchase(), `${k}-purchase-again`);
                            return {login: [l.url, l.h1], landed: [s.url, s.heading, s.chain], again: {url: a.url, h1: a.h1, title: a.title, rows: a.rows, tops: a.tops, send: a.send, chain: a.chain, text: a.text}};
                        });
                    }
                    await step('notify', async () => {
                        await p.as(`${t}rd`, t); await p.land(bookUrl, 'pay-book'); await p.press(purchase(), 'pay-page');
                        const n = await p.press(p.send(), 'pay-notify'); const m = await mail(pc, MANUAL_MAIL); const c = await p.press(p.cont(), 'pay-continue');
                        return {h1: n.h1, text: n.text, mail: {from: m.from, to: m.to, text: m.text}, cont: [c.url, c.h1]};
                    });
                    await step('no request', async () => { const f = await p.land(at(t, '/payment/pay/999999'), 'no-request'); return {h1: f.h1, text: f.text, chain: f.chain}; });
                    await step('emptied while the page is open', async () => {
                        await p.land(bookUrl, 'open-book'); await p.press(purchase(), 'open-page');
                        const s = await mg.settings(t, 'emptied', (x) => x.locator('textarea[name=manualInstructions]').fill(''));
                        const f = await p.press(p.send(), 'emptied-notify'); return {save: s, title: f.title, text: f.text, header: f.siteHeader, chain: f.chain};
                    });
                    await step('emptied: the book', async () => { const f = await p.land(bookUrl, 'emptied-book'); const a = await p.press(purchase(), 'emptied-purchase'); return {links: f.links.filter((l) => /PDF/.test(l.text)), after: {absent: a.absent, url: a.url, text: a.text, chain: a.chain}}; });
                } else {
                    fact('set up', await mg.settings(t, 'settings', async (x) => { await x.locator('input[name=accountName]').fill('test'); await x.locator('input[name=clientId]').fill('x'); await x.locator('input[name=secret]').fill('x'); }));
                    await p.as(`${t}rd`, t);
                    await step('test mode off', async () => { await p.land(bookUrl, 'off-book'); return p.press(purchase(), 'off-purchase'); });
                    fact('test mode ticked', await mg.settings(t, 'test-mode', async (x) => { await x.getByRole('group', {name: 'Test Mode', exact: true}).getByRole('checkbox').check(); }));
                    await step('test mode on', async () => { await p.land(bookUrl, 'on-book'); return p.press(purchase(), 'on-purchase'); });
                    fact('emptied', await mg.settings(t, 'emptied', (x) => x.locator('input[name=accountName]').fill('')));
                    await step('account emptied', async () => { const f = await p.land(bookUrl, 'emptied-book'); const a = await p.press(purchase(), 'emptied-purchase'); return {links: f.links.filter((l) => /PDF/.test(l.text)), after: {absent: a.absent, url: a.url, text: a.text, chain: a.chain}}; });
                    await step('method address, account emptied', async () => { const f = await p.land(at(t, '/payment/plugin/PaypalPayment'), 'emptied-method'); return {title: f.title, text: f.text, chain: f.chain}; });
                }
            }

            // ================================================================ ops
            if (part === 'ops') {
                const p = await someone();
                for (const who of [null, 'manager.maya', 'admin']) {
                    if (who) await p.as(who, app.contextPath);
                    for (const [k, a] of [['pay', '/payment/pay/999999'], ['plugin', '/payment/plugin/ManualPayment'], ['member', '/user/payMembership']]) {
                        await step(`${who || 'visitor'} ${k}`, async () => { const f = await p.land(at(app.contextPath, a), `${(who || 'visitor').split('.')[0]}-${k}`); return {url: f.url, title: f.title, text: flat(f.text, 200), chain: f.chain}; });
                    }
                }
            }
        } catch (e) {
            fact('PART FAILED', flat(e.stack || e.message, 1200));
        } finally {
            for (const p of people) { record(`k3-dialogs-${part}`, {[p.who]: p.dialogs}, {merge: true}); await p.close().catch(() => {}); }
        }
    }
    if (process.env.PROBE_RUN === 's2' && parts.includes('req')) {
        note('K3: on a journal\'s payment page "Send notification of payment" and "Continue" are links (role link; the first is drawn as a button); each opening of the notification page\'s address sends the email again, so count emails before any reload or Back.');
        note('K3: publishing is "Schedule For Publication" (workflowMenuKey=publication_titleAbstract) › select[name=issueId] › "Save" › the window with "Publication Fee not paid…" or "Publish"; the Tasks panel\'s "Delete" asks nothing.');
        note('K3: the context key `contributors` of a seeded submission is refused on 3.5 (400): WorkflowPage.addContributor() adds one on screen.');
    }
});
