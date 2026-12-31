// U52 on stable-3_5_0, claim check chunk K4: recording the APC and publishing (spec
// lines/stable-3_5_0/docs/specs/U52-payments-and-apcs.md: Fields, the workflow's "Payments" menu; Rules 13 to 16; Side effects, the
// record; Cross-feature interactions; register A2 A6 A15 A16; notes v3, v4).
//
// One script, no state file: every part seeds its own scratch contexts (tag prefix u52cd<part>). PART= one or more, comma separated:
//   stages  OJS  Rule 13, Fields: the header and the menu on a draft, at every stage, declined, scheduled, published, on every kind of
//                workflow page; a journal with payments but no APC as the control
//   roles   OJS  Actors row 4, A6: one account per role on one Copyediting submission, the Authors, a manager who is only the
//                Author, the Site Administrator (enrolled as a manager; with Reader alone: K1's part `siteadmin`)
//   unsaved OJS  Rule 13: an option chosen without "Save" and every way out (the button, a click elsewhere, Escape, another workflow page,
//                "Close", a reload, Back); two editors on one submission; the panel's keyboard use
//   record  OJS  Rule 14, Side effects, A16: every save and re-save, the amount and currency changed on screen in between, the
//                list, the stored rows, the Activity Log, the mailboxes and Tasks panels, with a request as the control
//   payer   OJS  Rule 14, A15: two and three Authors assigned, ten "Paid" each; the only Author; no Author assigned
//   pub     OJS  Rule 15, v3, A6: the publish window for a fee never requested, requested, waived, paid, with a published and a
//                future issue; published, "Unpaid", a new version; recorded by a Copyeditor and a Layout Editor
//   task    OJS  Rule 16, v4, A2: two requests, two Authors, "Paid" and "Waived", the task pressed, notified again, published; PayPal
//   more    OJS  Rules 13, 15, the other ends: a manager who is only the Author records the fee; "Unpaid" saved on a scheduled article
//                before its issue is published, after "Unschedule" and on an unpublished version; saved while a publish window is open
//   online  OJS  A2, its PayPal half: a requested fee completed with PayPal's return run from PHP (main's U52/I27C/fulfil.php), the
//                two Authors' Tasks panels before and after, a second request left alone as the control
//   omp     OMP  the absence control, a press with payments set up    ops  OPS  the absence control, a preprint server
// The script takes the app's shared lock itself and gives it up between screens every HOLD seconds, so it is NOT wrapped in
// bin/app-lock.sh. Each part twice, PROBE_RUN=s1 then s2 (parts side by side through bin/par.sh):
//   PART=stages,roles PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U52-stable-3_5_0 PROBE_AGENT=ccK4 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U52-stable-3_5_0/K4/k4.js
// main's kept scripts cover part of the same lines and run on this version too: shared/playwright/checks/U52/I1215/i1215.js (phases seed,
// stages, roles, unsaved, record, ctl, payer, api) and U52/K3/k3.js (seed, roles, rec, waive, cur; its pub and pub2 stop at the issue window).
// Facts: k4-<part>-facts-<run>-<app>.json; each screen <part>-<label>-<run>-<app>.json / .png. Database reads are evidence only. Records,
// asserts nothing.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, shot, record, loc, note, idle, tag, sql, cli} = kit;

const ROOT = path.resolve(__dirname, '../../../../../../..');
const FULFIL = path.join(ROOT, 'shared/playwright/checks/U52/I27C/fulfil.php');
const HOLD = 150;
const T = 45_000;
const ALL = {ojs: ['stages', 'roles', 'unsaved', 'record', 'payer', 'pub', 'task', 'more', 'online'], omp: ['omp'], ops: ['ops']};
const INSTR = 'Pay by bank transfer to account 444.\nQuote your submission number.';
const FEE_LINE = 'Publication Fee not paid. To schedule item for publication notify author to pay fee or waive fee.';
const DUE = /publication fee is due/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');

let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
async function screen(p) { const s = await kit.screen(p); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; }

kit.forEachApp(async (app) => {
    appName = app.name; await take();
    const parts = (process.env.PART ? process.env.PART.split(',') : ALL[app.name]).filter((p) => ALL[app.name].includes(p));
    const at = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    try { for (const part of parts) {
        const fact = (k, v) => { record(`k4-${part}-facts`, {[k]: v}, {merge: true}); console.log(`[${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 1400)); };
        const people = [];

        async function someone() {
            const {page, close} = await launch(app);
            const P = {page, close, who: 'visitor', dialogs: []};
            people.push(P);
            page.on('dialog', async (d) => { P.dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
            P.snap = async (label, extra = {}) => {
                const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300)}));
                record(`${part}-${label}`, {...s, ...extra, who: P.who});
                await shot(page, `${part}-${label}`).catch(() => {});
                return s;
            };
            P.as = async (user, ctx) => { await signIn(page, user, {contextPath: ctx}); await idle(page).catch(() => {}); P.who = user; };

            // ------------------------------------------------------------ the workflow's header and its menu
            const root = () => page.locator('.pkpWorkflow__submissionPayments').first();
            const btn = () => root().getByRole('button', {name: 'Payments', exact: true});
            const panel = () => root().locator('.pkpDropdown__content');
            P.btn = btn; P.panel = panel;
            const header = () => page.evaluate(() => {
                const vis = (e) => e.getClientRects().length > 0;
                const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
                const d = [...document.querySelectorAll('[role=dialog]')].filter(vis)[0];
                if (!d) return {noWorkflow: true, h1: t((document.querySelector('h1') || {}).innerText), text: t(document.body.innerText).slice(0, 260)};
                const h = d.querySelector('[data-cy="sidemodal-header"]') || d;
                const b = [...h.querySelectorAll('button, a')].filter(vis).map((e) => ({name: t(e.innerText || e.getAttribute('aria-label')), x: Math.round(e.getBoundingClientRect().left)})).filter((e) => e.name);
                return {buttons: b.map((e) => e.name), leftToRight: [...b].sort((x, y) => x.x - y.x).map((e) => e.name), payments: !!d.querySelector('.pkpWorkflow__submissionPayments'), heading: t((d.querySelector('h2') || {}).innerText).slice(0, 120)};
            }).catch((e) => ({err: flat(e.message, 200)}));
            P.header = header;
            P.errorWindow = async () => {
                const err = page.getByRole('dialog', {name: 'Error', exact: true}).first();
                if (!(await err.count())) return null;
                const text = flat(await err.innerText()); await err.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(900); return text;
            };
            P.open = async (ctx, id, label, {key, author} = {}) => {
                await page.goto(at(ctx, `/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`)); await idle(page);
                await page.locator('[role="dialog"]:visible').first().waitFor({timeout: 15_000}).catch(() => {});
                await idle(page); await sleep(700);
                await P.snap(label);
                const errorWindow = await P.errorWindow();
                return {...await header(), ...(errorWindow ? {errorWindow} : {})};
            };
            const readPanel = () => panel().evaluate((el) => ({
                text: el.innerText.split('\n').map((x) => x.trim()).filter(Boolean),
                legends: [...el.querySelectorAll('legend')].map((x) => x.innerText.trim()),
                options: [...el.querySelectorAll('input[type=radio]')].map((r) => `${(r.closest('label') || r.parentElement).innerText.trim()}${r.checked ? '*' : ''}`),
                buttons: [...el.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => `${b.innerText.trim()}${b.disabled ? ' (greyed)' : ''}`),
            }), null, {timeout: 5000}).catch(() => null);
            P.readPanel = readPanel;
            P.chosen = (m) => (m ? ((m.options.find((o) => o.endsWith('*')) || '').replace('*', '') || 'none') : 'no panel');
            /** Press "Payments" (when its panel is not open) and read the panel. */
            P.menu = async (label) => {
                if (!(await btn().count())) return null;
                await loc(page, 'workflow header: "Payments"', btn());
                await sleep(1300); // a panel whose focus went elsewhere closes itself within a second
                if (!(await panel().count())) await btn().click();
                await panel().locator('input[type=radio]').first().waitFor({timeout: T}).catch(() => {});
                await idle(page);
                const m = await readPanel();
                if (label) await P.snap(label, {menu: m});
                return m;
            };
            P.closeMenu = async () => { await sleep(1300); if (await panel().count()) { await btn().click().catch(() => {}); await sleep(600); } return !(await panel().count()); };
            P.choose = (option) => panel().getByRole('radio', {name: option, exact: true}).check();
            /** Choose and press "Save": the answer, what shows at once, and the panel afterwards. */
            P.save = async (option, label) => {
                const from = P.chosen(await P.menu());
                await P.choose(option);
                const reqs = [];
                const on = (r) => { if (r.method() !== 'GET') reqs.push(`${r.method()}${r.headers()['x-http-method-override'] ? ` as ${r.headers()['x-http-method-override']}` : ''} ${rel(r.url()).replace(/^\/[^/]+/, '')} ${flat(r.postData(), 80) || ''}`); };
                page.on('request', on);
                const w = page.waitForResponse((r) => /\/_submissions\/\d+\/payment(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).then(async (r) => `${r.status()} ${flat(await r.text().catch(() => ''), 160)}`).catch(() => 'no request');
                const b = panel().getByRole('button', {name: 'Save', exact: true});
                await loc(page, 'Payments menu: "Save"', b);
                await b.click();
                const answer = await w;
                const saved = await panel().locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 4000}).then(() => true).catch(() => false);
                const m = await readPanel();
                const s = await P.snap(label, {menu: m});
                page.off('request', on);
                return {from, answer, saved, now: P.chosen(m), panelStays: !!m, panel: m && m.text, reqs, notices: s.notices};
            };
            P.fresh = async (ctx, id, label) => { await P.open(ctx, id, `${label}-wf`); const m = await P.menu(label); await P.closeMenu(); return P.chosen(m); };
            // ------------------------------------------------------------ the list, the Activity Log, the Tasks panel
            P.list = async (ctx, label) => {
                await page.goto(at(ctx, '/payments')); await idle(page);
                await page.locator('#subscriptionsTabs a[name="payments"]').first().click(); await idle(page); await sleep(900); await idle(page);
                const o = await page.locator('#subscriptionsTabs .pkp_controllers_grid:visible').last().evaluate((g) => {
                    const t = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0;
                    return {columns: [...g.querySelectorAll('thead th')].filter(vis).map((e) => t(e.innerText)).filter(Boolean), rows: [...g.querySelectorAll('tbody tr')].filter(vis).map((r) => [...r.children].map((c) => t(c.innerText)).join(' | ')).filter(Boolean)};
                }, null, {timeout: 6000}).catch(() => null);
                await P.snap(label, {list: o});
                return o;
            };
            const win = () => page.locator('[role="dialog"]:visible').last();
            P.log = async (ctx, id, label) => {
                await P.open(ctx, id, `${label}-wf`);
                await page.getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await idle(page); await sleep(1500); await idle(page);
                const rows = (await win().locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 160)).filter(Boolean);
                await P.snap(label, {rows});
                return rows;
            };
            P.tasks = async (ctx, label, {author} = {}) => {
                await page.goto(at(ctx, `/dashboard/${author ? 'mySubmissions' : 'editorial'}`)); await idle(page);
                const bell = page.getByRole('button', {name: /^Tasks/}).first();
                await bell.click(); await idle(page); await sleep(900); await idle(page);
                const rows = (await win().locator('tr.gridRow').allInnerTexts().catch(() => [])).map((r) => flat(r));
                await P.snap(label, {rows});
                return rows;
            };
            /** Press the fee's task of one submission in the open Tasks panel. */
            P.pressTask = async (title, label) => {
                const row = win().locator('tr.gridRow').filter({hasText: DUE}).filter({hasText: title}).first();
                if (!(await row.count())) return {noTask: true};
                await Promise.all([page.waitForURL(/\/payment\//, {timeout: T}).catch(() => null), row.locator('a').filter({hasText: DUE}).first().click()]);
                await idle(page); await P.snap(label);
                return {url: rel(page.url()).replace(/^\/[^/]+/, ''), title: await page.title(), main: flat(await page.locator('.pkp_structure_main').first().innerText().catch(() => null), 260)};
            };
            P.notify = async (label) => {
                await page.getByRole('link', {name: 'Send notification of payment', exact: true}).click(); await idle(page); await P.snap(label);
                return flat(await page.locator('.pkp_structure_main').first().innerText().catch(() => null), 160);
            };
            // ------------------------------------------------------------ settings, fees, the request
            P.fee = async (ctx, value, label) => {
                await page.goto(at(ctx, '/payments')); await idle(page);
                await page.locator('#subscriptionsTabs a[name="paymentTypes"]').first().click(); await idle(page);
                const box = page.locator('#paymentTypesForm input[name="publicationFee"]'); await box.waitFor({timeout: T}); await box.fill(String(value)); await box.blur();
                const w = page.waitForResponse((r) => /savePaymentTypes/.test(r.url()), {timeout: T}).then((r) => r.status()).catch(() => null);
                await page.locator('#paymentTypesForm').getByRole('button', {name: 'Save', exact: true}).click(); const s = await w; await idle(page); await P.snap(label); return s;
            };
            P.currency = async (ctx, code, label) => {
                await page.goto(at(ctx, '/management/settings/distribution')); await idle(page);
                await page.locator('#payments-button').click(); const f = page.locator('#payments'); await f.locator('select[name=currency]').waitFor({timeout: T}); await idle(page);
                await f.locator('select[name=currency]').selectOption(code);
                const w = page.waitForResponse((r) => /\/_payments/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).then((r) => r.status()).catch(() => null);
                await f.getByRole('button', {name: 'Save', exact: true}).click(); const s = await w; await idle(page); await P.snap(label); return s;
            };
            P.request = async (ctx, id, label) => {
                await P.open(ctx, id, `${label}-wf`, {key: 'workflow_1'});
                await page.getByRole('button', {name: 'Accept and Skip Review', exact: true}).first().click();
                await page.waitForURL(/\/decision\//, {timeout: T}).catch(() => {}); await idle(page); await sleep(600);
                const first = flat(await page.locator('main h1').first().innerText().catch(() => null)); await P.snap(label);
                const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
                for (let i = 0; i < 7 && !(await rec.isVisible().catch(() => false)); i++) {
                    await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(page);
                    await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(400);
                }
                const w = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).then((r) => r.status()).catch(() => null);
                await rec.click(); const status = await w; await idle(page); await sleep(600);
                return {first, status};
            };
            // ------------------------------------------------------------ publishing
            const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
            P.wf = (ctx) => new WorkflowPage(page, ctx);
            const dialogText = async () => { const d = page.locator('[role="dialog"]:visible').last(); return {title: flat(await d.getAttribute('aria-label').catch(() => null) || await d.locator('h1, h2').first().innerText().catch(() => null), 120), text: flat(await d.locator('.pkpWorkflow__publishModal').first().innerText({timeout: 3000}).catch(async () => d.innerText()), 600), lines: (await d.locator('.pkpWorkflow__publishModal li').allInnerTexts().catch(() => [])).map((x) => flat(x)), buttons: (await d.locator('.pkpWorkflow__publishModal').getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x)).filter(Boolean)}; };
            /** Press the publish button on "Title & Abstract"; `issue` picks one when the issue window opens. `confirm` presses the button. */
            P.publish = async (ctx, id, label, {issue = 'Vol. 1 No. 1', button = 'Schedule For Publication', confirm = null, stay = false} = {}) => {
                const o = {};
                if (!stay) o.header = (await P.open(ctx, id, `${label}-wf`, {key: 'publication_titleAbstract'})).payments;
                const right = page.locator('[data-cy="workflow-controls-right"]');
                await right.getByRole('button').first().waitFor({timeout: T}).catch(() => {});
                o.offered = (await right.getByRole('button').allInnerTexts()).map((x) => flat(x));
                const b = right.getByRole('button', {name: button, exact: true}).first();
                if (!(await b.count())) return {...o, noButton: true};
                await loc(page, `workflow: "${button}"`, b);
                await b.click(); await idle(page);
                await page.locator('select[name="issueId"], .pkpWorkflow__publishModal').first().waitFor({timeout: T}).catch(() => {}); await sleep(600);
                const sel = page.locator('[role="dialog"]:visible').last().locator('select[name="issueId"]');
                if (await sel.count()) {
                    const d = page.locator('[role="dialog"]:visible').last();
                    o.first = flat(await d.innerText(), 260); await P.snap(`${label}-issue`);
                    await sel.selectOption(await sel.locator('option').filter({hasText: issue}).first().getAttribute('value'));
                    await d.getByRole('button', {name: 'Save', exact: true}).click();
                    await page.locator('select[name="issueId"]').first().waitFor({state: 'hidden', timeout: T}).catch(() => { o.issueWindowStays = true; }); await idle(page);
                    await page.locator('.pkpWorkflow__publishModal').first().waitFor({timeout: T}).catch(() => {}); await sleep(600);
                } else o.first = 'the last window';
                Object.assign(o, await dialogText());
                o.feeLine = o.lines.includes(FEE_LINE);
                const s = await P.snap(label); o.notices = s.notices;
                const d = page.locator('[role="dialog"]:visible').last();
                if (confirm) {
                    const w = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()), {timeout: T}).then((r) => r.status()).catch(() => null);
                    await d.locator('.pkpWorkflow__publishModal').getByRole('button', {name: confirm, exact: true}).click(); o.published = await w; await idle(page); await sleep(1500); await idle(page);
                    const s2 = await P.snap(`${label}-confirmed`); o.after = (await right.getByRole('button').allInnerTexts()).map((x) => flat(x)); o.status = (flat((s2.text || {}).dialog, 1500) || '').match(/Status: \w+/)?.[0];
                } else { await d.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(900); }
                return o;
            };
            return P;
        }

        // ---------------------------------------------------------------- seeds and evidence
        const U = (t, k, role, g, f) => ({username: `${t}${k}`, roles: [].concat(role), givenName: g, familyName: f});
        const pay = (more = {}) => ({currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: INSTR, publicationFee: 50, ...more});
        async function context(name, body = {}, extra = []) {
            const t = tag(`u52cd${name}`);
            const r = await app.api.createContext({tag: t, context: {name: `U52 ${name} ${t}`, acronym: 'KDR', contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`},
                users: [U(t, 'mg', 'manager', 'Maya', 'Manager'), U(t, 'se', 'sectionEditor', 'Sena', 'Section'), U(t, 'au', 'author', 'Alex', 'Author'), ...extra.map((e) => U(t, ...e))], ...body});
            note(`K4 [${app.name}] ${part}: scratch context ${t}`);
            return {t, id: r.contextId, u: (k) => `${t}${k}`};
        }
        const submission = async (J, key, {who = [], submitter = 'au', ...body} = {}) => {
            const s = await app.api.createSubmission({tag: `${J.t}${key}`, context: J.t, submitter: J.u(submitter), title: `Tidal ${key} ${J.t}`,
                ...(body.submitted === false ? {} : {participants: [{username: J.u('se'), role: 'sectionEditor'}, ...who.map(([k, role]) => ({username: J.u(k), role}))]}), ...body});
            return {id: s.submissionId, title: `Tidal ${key} ${J.t}`, rounds: s.reviewRounds};
        };
        const step = async (k, fn) => {
            try { const v = await fn(); if (v !== undefined) fact(k, v); return v; } catch (e) {
                fact(`${k} FAILED`, flat(e.stack || e.message, 900)); for (const p of people) await p.snap(`zz-${k.replace(/\W+/g, '-')}-${p.who.slice(-2)}`).catch(() => {}); return null;
            }
        };
        const rows = (J) => (sql(app, `SELECT u.username, c.assoc_id, c.amount, c.currency_code_alpha, c.payment_method_plugin_name, c.timestamp FROM completed_payments c LEFT JOIN users u USING (user_id) WHERE c.context_id=${Number(J.id)} ORDER BY c.completed_payment_id`) || '').split('\n').filter(Boolean)
            .map((l) => { const [user, sub, amount, currency, method, time] = l.split('|'); return {user: user.replace(J.t, ''), sub: Number(sub), amount, currency, method, time}; });
        const mails = async (J, keys) => { const o = {}; for (const k of keys) o[k] = await app.mail.count({to: `${J.u(k)}@mail.test`}).catch((e) => flat(e.message, 80)); return o; };
        const V1 = {volume: 1, number: 1, year: 2026}, V2 = {volume: 1, number: 2, year: 2026};
        const ISSUES = {issues: [{...V1, published: true}, {...V2, published: false}]};
        const COPY = {decisions: ['skipExternalReview']}, PROD = {decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', file: 'article.pdf'}]};

        try {
            // ================================================================ stages
            if (part === 'stages') {
                const J = await context('stages', {payments: pay({publicationFee: undefined}), ...ISSUES});
                const S = {};
                S.published = await submission(J, 'published', {published: true, issue: V1, galleys: PROD.galleys});
                S.scheduled = await submission(J, 'scheduled', {published: true, issue: V2, galleys: PROD.galleys});
                S.draft = await submission(J, 'draft', {submitted: false});
                S.submission = await submission(J, 'submission');
                S.review = await submission(J, 'review', {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]});
                S.copyediting = await submission(J, 'copyediting', COPY);
                S.production = await submission(J, 'production', PROD);
                S.declined = await submission(J, 'declined', {decisions: ['initialDecline']});
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                await step('control: payments set up, no APC', async () => { const o = {}; for (const k of ['submission', 'production', 'published']) o[k] = (await mg.open(J.t, S[k].id, `no-apc-${k}`)).buttons; return o; });
                fact('APC saved', await mg.fee(J.t, 50, 'apc'));
                for (const k of Object.keys(S)) await step(k, async () => { const h = await mg.open(J.t, S[k].id, `${k}-wf`); const m = await mg.menu(`${k}-menu`); await mg.closeMenu(); return {left: h.leftToRight, heading: h.heading, noWorkflow: h.noWorkflow, text: h.text, menu: m && m.text, legends: m && m.legends, options: m && m.options, buttons: m && m.buttons}; });
                await step('every page of one workflow', async () => {
                    const o = {}; for (const key of ['workflow_1', 'workflow_4', 'workflow_5', 'publication_titleAbstract', 'publication_contributors', 'publication_metadata', 'publication_galleys', 'publication_license', 'publication_issue']) { const h = await mg.open(J.t, S.production.id, `page-${key}`, {key}); o[key] = h.leftToRight; } return o;
                });
                fact('dialogs', mg.dialogs);
            }

            // ================================================================ roles
            if (part === 'roles') {
                const LEVELS = [['ed', 'editor', 'Edda', 'Editor'], ['pe', 'productionEditor', 'Pete', 'Prod'], ['s2', 'sectionEditor', 'Otto', 'Other'], ['ge', 'guestEditor', 'Gia', 'Guest'], ['ce', 'copyeditor', 'Cora', 'Copy'], ['le', 'layoutEditor', 'Lars', 'Layout'], ['pr', 'proofreader', 'Prue', 'Proof'], ['fu', 'funding', 'Finn', 'Fund'], ['ds', 'designer', 'Dora', 'Design'], ['ix', 'indexer', 'Inga', 'Index'], ['mk', 'marketing', 'Mark', 'Market'], ['eb', 'editorialBoardMember', 'Ebba', 'Board']];
                const J = await context('roles', {payments: pay()}, [...LEVELS, ['a2', 'author', 'Bea', 'Coauthor'], ['tr', 'translator', 'Tara', 'Trans'], ['rv', 'externalReviewer', 'Rolf', 'Reviewer'], ['rd', 'reader', 'Rosa', 'Reader'], ['sm', 'subscriptionManager', 'Sami', 'Subs'], ['ma', ['manager', 'author'], 'Mina', 'Both']]);
                const S = await submission(J, 'one', {...COPY, who: [...LEVELS.filter(([k]) => !['ed', 'pe', 's2'].includes(k)).map(([k, r]) => [k, r]), ['a2', 'author'], ['tr', 'translator']]});
                const own = await submission(J, 'own', {submitter: 'ma'});
                const p = await someone();
                for (const k of ['mg', 'ed', 'pe', 'se', 's2', ...LEVELS.slice(3).map(([x]) => x), 'admin', 'sm', 'rv', 'rd', 'au', 'a2', 'tr']) await step(k, async () => {
                    await p.as(k === 'admin' ? 'admin' : J.u(k), J.t);
                    const h = await p.open(J.t, S.id, `${k}-wf`); const m = h.payments ? await p.menu(`${k}-menu`) : null; await p.closeMenu().catch(() => {});
                    const o = {left: h.leftToRight, menu: m && m.options, buttons: m && m.buttons, noWorkflow: h.noWorkflow, text: h.noWorkflow || !h.payments ? h.text || h.heading : undefined, errorWindow: h.errorWindow};
                    if (['au', 'a2', 'tr'].includes(k)) { const a = await p.open(J.t, S.id, `${k}-author-wf`, {author: true}); o.authorView = a.leftToRight; o.authorPayments = a.payments; }
                    return o;
                });
                await step('a manager who is only the Author', async () => { await p.as(J.u('ma'), J.t); const a = await p.open(J.t, own.id, 'ma-editorial-wf'); const m = a.payments ? await p.menu('ma-menu') : null; const b = await p.open(J.t, own.id, 'ma-author-wf', {author: true}); return {editorial: a.leftToRight, menu: m && m.options, error: a.errorWindow, author: b.leftToRight}; });
            }

            // ================================================================ unsaved
            if (part === 'unsaved') {
                const J = await context('unsaved', {payments: pay()});
                const A = await submission(J, 'a', COPY), B = await submission(J, 'b', COPY);
                const p = await someone(); await p.as(J.u('se'), J.t); const page = p.page;
                const ways = {
                    'the button again': async () => { await p.btn().click(); },
                    'a click elsewhere in the workflow': async () => { await page.locator('[role="dialog"]:visible h2').first().click(); },
                    'Escape': async () => { await page.keyboard.press('Escape'); },
                    'Tab past "Save"': async () => { for (let i = 0; i < 4; i++) await page.keyboard.press('Tab'); },
                    'another workflow page': async () => { await page.locator('[role="dialog"]:visible').first().getByText('Submission', {exact: true}).first().click(); },
                };
                for (const [k, go] of Object.entries(ways)) await step(`chosen, then ${k}`, async () => {
                    const s = k.replace(/\W+/g, '-'); await p.open(J.t, A.id, `${s}-wf`); const from = p.chosen(await p.menu()); await p.choose('Paid'); await go(); await sleep(2500); await idle(page).catch(() => {});
                    const o = {from, workflowStays: (await p.header()).payments || false, panelClosed: !(await p.panel().count()), url: rel(page.url()).replace(/^\/[^/]+/, '')}; await p.snap(`${s}-left`);
                    if (o.workflowStays) o.reopened = p.chosen(await p.menu(`${s}-reopened`)); o.afterReload = await p.fresh(J.t, A.id, `${s}-again`); o.rows = rows(J).length; o.dialogs = p.dialogs.splice(0); return o;
                });
                await step('chosen, then the workflow\'s "Close", then the list\'s own row', async () => {
                    await page.goto(at(J.t, '/dashboard/editorial')); await idle(page); const view = page.locator('table tr').filter({hasText: A.title}).getByRole('button', {name: 'View'}).first();
                    await view.click(); await idle(page); await sleep(900); await p.menu(); await p.choose('Waived'); await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1500); await idle(page);
                    const o = {closed: !(await p.btn().count()), dialogs: p.dialogs.splice(0)}; const s = await p.snap('close-left'); o.notices = s.notices; await view.click(); await idle(page); await sleep(900); o.reopened = p.chosen(await p.menu('close-reopened')); return o;
                });
                await step('chosen, then the browser\'s Back', async () => {
                    await p.choose('Paid'); await page.goBack().catch(() => {}); await sleep(1500); await idle(page); const o = {url: rel(page.url()).replace(/^\/[^/]+/, ''), dialogs: p.dialogs.splice(0), workflowStays: !!(await p.btn().count())}; await p.snap('back-left'); o.afterReload = await p.fresh(J.t, A.id, 'back-again'); return o;
                });
                await step('chosen, then a reload', async () => { await p.menu(); await p.choose('Paid'); await page.reload(); await idle(page); await sleep(900); return {dialogs: p.dialogs.splice(0), now: p.chosen(await p.menu('reload-again')), rows: rows(J).length}; });
                await step('"Unpaid" saved with nothing recorded', async () => p.save('Unpaid', 'unpaid-on-nothing'));
                await step('two editors on one submission', async () => {
                    const q = await someone(); await q.as(J.u('mg'), J.t);
                    await p.open(J.t, B.id, 'two-se-wf'); await q.open(J.t, B.id, 'two-mg-wf'); const o = {se: p.chosen(await p.menu()), mg: p.chosen(await q.menu())};
                    o.mgSaves = (await q.save('Paid', 'two-mg-paid')).answer; await p.closeMenu(); o.seReopens = p.chosen(await p.menu('two-se-stale')); o.seSavesWaived = (await p.save('Waived', 'two-se-waived')).answer; o.rows = rows(J); o.seReloads = await p.fresh(J.t, B.id, 'two-se-again'); return o;
                });
            }

            // ================================================================ record
            if (part === 'record') {
                const J = await context('record', {payments: pay()}, [['a2', 'author', 'Bea', 'Coauthor'], ['ce', 'copyeditor', 'Cora', 'Copy']]);
                const A = await submission(J, 'a', {who: [['a2', 'author'], ['ce', 'copyeditor']]}), C = await submission(J, 'control', {who: [['a2', 'author']]});
                const se = await someone(); await se.as(J.u('se'), J.t); const mg = await someone(); await mg.as(J.u('mg'), J.t);
                const EVERY = ['au', 'a2', 'se', 'mg', 'ce', 'pc'];
                await step('before', async () => ({mails: await mails(J, EVERY), log: (await se.log(J.t, A.id, 'log-before')).length, list: await mg.list(J.t, 'list-before'), seTasks: await se.tasks(J.t, 'se-tasks-before'), mgTasks: await mg.tasks(J.t, 'mg-tasks-before')}));
                const go = (n, who, option) => step(`${n} ${option} by ${who.who.slice(-2)}`, async () => {
                    const s = `${n}-${option}`; await who.open(J.t, A.id, `${s}-wf`); const o = await who.save(option, s); await who.closeMenu(); o.reopened = who.chosen(await who.menu()); await who.closeMenu();
                    o.reloaded = await who.fresh(J.t, A.id, `${s}-reloaded`); o.list = (await mg.list(J.t, `${s}-list`))?.rows; o.stored = rows(J); return o;
                });
                await go(1, se, 'Paid'); await go(2, se, 'Paid'); await go(3, se, 'Waived'); await go(4, se, 'Waived'); await go(5, mg, 'Waived'); await go(6, mg, 'Paid');
                fact('the fee and currency changed', [await mg.fee(J.t, '75.5', 'fee-changed'), await mg.currency(J.t, 'EUR', 'currency-changed')]);
                await go(7, se, 'Paid'); await go(8, se, 'Unpaid'); await go(9, se, 'Unpaid'); await go(10, se, 'Paid'); await go(11, mg, 'Waived'); await go(12, mg, 'Unpaid'); await go(13, mg, 'Waived');
                await step('after', async () => { await sleep(4000); return {mails: await mails(J, EVERY), log: (await se.log(J.t, A.id, 'log-after')).length, seTasks: await se.tasks(J.t, 'se-tasks-after'), mgTasks: await mg.tasks(J.t, 'mg-tasks-after')}; });
                await step('Tasks panels of the Authors after', async () => { const p = await someone(); const o = {}; for (const k of ['au', 'a2']) { await p.as(J.u(k), J.t); o[k] = await p.tasks(J.t, `${k}-tasks-after`, {author: true}); } return o; });
                await step('control: a request', async () => { const r = await se.request(J.t, C.id, 'control-request'); await sleep(4000); return {...r, mails: await mails(J, EVERY), log: (await se.log(J.t, C.id, 'control-log')).length}; });
                await step('a row of the list pressed', async () => {
                    await mg.list(J.t, 'row-before'); const reqs = []; const on = (r) => reqs.push(`${r.method()} ${rel(r.url())}`); mg.page.on('request', on); const u = mg.page.url();
                    await mg.page.locator('#subscriptionsTabs tr.gridRow td').first().click(); await sleep(1500); mg.page.off('request', on); await mg.snap('row-pressed'); return {reqs, same: u === mg.page.url(), windows: await mg.page.locator('[role=dialog]:visible').count()};
                });
                await step('what the menu\'s own request answers', async () => { const w = mg.page.waitForResponse((r) => /submissionPayment/.test(r.url()), {timeout: T}); await mg.open(J.t, A.id, 'answer-wf'); const r = await w; const b = await r.text(); return {status: r.status(), method: /Waiver|ManualPayment/.test(b), body: flat(b, 900)}; });
            }

            // ================================================================ payer
            if (part === 'payer') {
                const J = await context('payer', {payments: pay()}, [['a2', 'author', 'Bea', 'Coauthor'], ['a3', 'author', 'Cid', 'Third']]);
                const S = {one: await submission(J, 'one'), two: await submission(J, 'two', {who: [['a2', 'author']]}), three: await submission(J, 'three', {who: [['a2', 'author'], ['a3', 'author']]}), none: await submission(J, 'none')};
                const se = await someone(); await se.as(J.u('se'), J.t); const mg = await someone(); await mg.as(J.u('mg'), J.t);
                for (const [k, n] of [['one', 3], ['two', 10], ['three', 10]]) await step(k, async () => {
                    const o = {assigned: (sql(app, `SELECT u.username FROM stage_assignments sa JOIN users u USING (user_id) JOIN user_groups g USING (user_group_id) WHERE sa.submission_id=${S[k].id} AND g.role_id=65536 ORDER BY sa.stage_assignment_id`) || '').split('\n').map((x) => x.replace(J.t, '')), payers: []};
                    for (let i = 0; i < n; i++) { const p = i % 2 ? mg : se; await p.open(J.t, S[k].id, `${k}-wf`); await p.save('Paid', `${k}-paid-${i}`); const r = rows(J).filter((x) => x.sub === S[k].id); o.payers.push(`${p.who.slice(-2)}: ${r.map((x) => x.user).join()}`); if (i === 0 || i === n - 1) o[`list ${i}`] = (await mg.list(J.t, `${k}-list-${i}`))?.rows; if (i < n - 1) { await p.open(J.t, S[k].id, `${k}-wf`); await p.save('Unpaid', `${k}-unpaid`); } }
                    return o;
                });
                await step('no Author assigned', async () => {
                    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js'); const o = {classes: Object.keys(require('../../../pages/StageParticipantsPages.js'))};
                    await mg.open(J.t, S.none.id, 'none-before', {key: 'workflow_1'});
                    const page = mg.page; const li = page.getByRole('button', {name: /Alex Author.*More Actions/}).first(); await li.click(); await page.getByRole('menuitem', {name: 'Remove', exact: true}).click(); await idle(page); await sleep(700);
                    const d = page.locator('[role="dialog"]:visible').last(); o.asks = flat(await d.innerText(), 260); await mg.snap('none-remove'); await d.getByRole('button', {name: 'OK', exact: true}).first().click(); await idle(page); await sleep(1200);
                    o.left = (sql(app, `SELECT count(*) FROM stage_assignments sa JOIN user_groups g USING (user_group_id) WHERE sa.submission_id=${S.none.id} AND g.role_id=65536`));
                    await mg.open(J.t, S.none.id, 'none-wf'); o.paid = await mg.save('Paid', 'none-paid'); o.errorWindow = await mg.errorWindow(); await sleep(1500); await mg.snap('none-paid-later'); o.reloaded = await mg.fresh(J.t, S.none.id, 'none-reloaded');
                    o.paidAgainBySe = (await (async () => { await se.open(J.t, S.none.id, 'none-se-wf'); return se.save('Paid', 'none-se-paid'); })()); await se.errorWindow();
                    await mg.open(J.t, S.none.id, 'none-wf2'); o.waived = await mg.save('Waived', 'none-waived'); await mg.closeMenu(); await mg.open(J.t, S.none.id, 'none-wf3'); o.paidOverWaived = await mg.save('Paid', 'none-paid-over-waived'); await mg.errorWindow(); o.afterThat = await mg.fresh(J.t, S.none.id, 'none-end'); o.stored = rows(J).filter((x) => x.sub === S.none.id); return o;
                });
            }

            // ================================================================ pub
            if (part === 'pub') {
                const J = await context('pub', {payments: pay(), ...ISSUES}, [['ce', 'copyeditor', 'Cora', 'Copy'], ['le', 'layoutEditor', 'Lars', 'Layout']]);
                const S = {never: await submission(J, 'never', PROD), waived: await submission(J, 'waived', PROD), asked: await submission(J, 'asked', {galleys: PROD.galleys}), future: await submission(J, 'future', PROD), helper: await submission(J, 'helper', {...PROD, who: [['ce', 'copyeditor'], ['le', 'layoutEditor']]}), copy: await submission(J, 'copy', {...COPY, galleys: PROD.galleys})};
                const mg = await someone(); await mg.as(J.u('mg'), J.t); const se = await someone(); await se.as(J.u('se'), J.t);
                const rec = (p, k, option, label) => step(`${k}: "${option}" saved by ${p.who.slice(-2)}`, async () => { await p.open(J.t, S[k].id, `${label}-wf`); const o = await p.save(option, label); return [o.answer, o.saved]; });
                await step('never requested, no issue', () => mg.publish(J.t, S.never.id, 'never-first'));
                await step('never requested, pressed again', () => mg.publish(J.t, S.never.id, 'never-second', {stay: true}));
                await step('never requested, the Section Editor', () => se.publish(J.t, S.never.id, 'never-se'));
                await step('a Copyediting article', () => mg.publish(J.t, S.copy.id, 'copy'));
                await step('a future issue', () => mg.publish(J.t, S.future.id, 'future', {issue: 'Vol. 1 No. 2'}));
                await step('requested', () => se.request(J.t, S.asked.id, 'asked-request'));
                await step('requested, unpaid', () => mg.publish(J.t, S.asked.id, 'asked'));
                await rec(mg, 'waived', 'Waived', 'waived-saved');
                await step('waived, published', () => mg.publish(J.t, S.waived.id, 'waived', {confirm: 'Publish'}));
                await step('saved in the same workflow, no reload', async () => { await mg.open(J.t, S.never.id, 'same-wf', {key: 'publication_titleAbstract'}); const s = await mg.save('Paid', 'same-paid'); await mg.closeMenu(); const a = await mg.publish(J.t, S.never.id, 'same-paid-window', {stay: true}); await mg.save('Unpaid', 'same-unpaid'); await mg.closeMenu(); const b = await mg.publish(J.t, S.never.id, 'same-unpaid-window', {stay: true}); return {s: s.answer, paid: [a.first, a.feeLine, a.text, a.buttons], unpaid: [b.first, b.feeLine, b.buttons]}; });
                await rec(mg, 'never', 'Paid', 'never-paid');
                await step('paid, published', () => mg.publish(J.t, S.never.id, 'never-published', {confirm: 'Publish'}));
                await rec(mg, 'future', 'Paid', 'future-paid');
                await step('paid, scheduled in the future issue', () => mg.publish(J.t, S.future.id, 'future-scheduled', {confirm: 'Schedule For Publication'}));
                await rec(mg, 'never', 'Unpaid', 'published-unpaid');
                await step('the published article after "Unpaid"', async () => { const h = await mg.open(J.t, S.never.id, 'published-unpaid-page', {key: 'publication_titleAbstract'}); const r = await fetch(at(J.t, `/article/view/${S.never.id}`)); return {left: h.leftToRight, articlePageForAVisitor: r.status}; });
                await step('a new version, unpaid', async () => { await mg.open(J.t, S.never.id, 'v2-before', {key: 'publication_titleAbstract'}); await mg.wf(J.t).createNewVersion(); await idle(mg.page); await sleep(1200); await mg.snap('v2-made'); await mg.open(J.t, S.never.id, 'v2-wf', {key: 'publication_titleAbstract'}); const right = mg.page.locator('[data-cy="workflow-controls-right"]'); const offered = await right.getByRole('button').allInnerTexts(); if (!offered.some((x) => x.trim() === 'Publish')) await mg.wf(J.t).chooseVersion(2); await idle(mg.page); return {offered: offered.map((x) => flat(x)), ...await mg.publish(J.t, S.never.id, 'v2', {stay: true, button: 'Publish'})}; });
                await rec(mg, 'never', 'Paid', 'v2-paid');
                await step('a new version, paid', async () => { await mg.open(J.t, S.never.id, 'v2b-wf', {key: 'publication_titleAbstract'}); if (!(await mg.page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Publish', exact: true}).count())) await mg.wf(J.t).chooseVersion(2); await idle(mg.page); return mg.publish(J.t, S.never.id, 'v2b', {stay: true, button: 'Publish', confirm: 'Publish'}); });
                await step('the scheduled article after "Unpaid"', async () => { await mg.open(J.t, S.future.id, 'future-unpaid-wf'); const o = await mg.save('Unpaid', 'future-unpaid'); const h = await mg.open(J.t, S.future.id, 'future-unpaid-page', {key: 'publication_titleAbstract'}); return {answer: o.answer, right: (await mg.page.locator('[data-cy="workflow-controls-right"]').getByRole('button').allInnerTexts()).map((x) => flat(x)), heading: h.heading}; });
                const as = await someone();
                await step('the Copyeditor saves "Paid", then "Unpaid"; the Layout Editor "Waived"', async () => { const o = {}; await as.as(J.u('ce'), J.t); await as.open(J.t, S.helper.id, 'ce-wf'); o.ce = (await as.save('Paid', 'ce-paid')); o.cePublish = await as.publish(J.t, S.helper.id, 'ce-publish'); o.unlocks = (await mg.publish(J.t, S.helper.id, 'helper-paid')).feeLine; await as.open(J.t, S.helper.id, 'ce-wf2'); o.ceUnpaid = (await as.save('Unpaid', 'ce-unpaid')).answer; o.locks = (await mg.publish(J.t, S.helper.id, 'helper-unpaid')).feeLine; await as.as(J.u('le'), J.t); await as.open(J.t, S.helper.id, 'le-wf'); o.le = (await as.save('Waived', 'le-waived')).answer; o.list = (await mg.list(J.t, 'helper-list'))?.rows; return o; });
                await step('the Layout Editor\'s waiver, published by the manager', () => mg.publish(J.t, S.helper.id, 'helper', {confirm: 'Publish'}));
            }

            // ================================================================ task
            if (part === 'task') {
                for (const method of ['manual', 'paypal']) {
                    const J = await context(`task${method === 'manual' ? 'm' : 'p'}`, {payments: method === 'manual' ? pay() : {currency: 'USD', paymentPluginName: 'PaypalPayment', publicationFee: 50}, issues: ISSUES.issues}, [['a2', 'author', 'Bea', 'Coauthor']]);
                    const f = (k, fn) => step(`${method}: ${k}`, fn);
                    const mg = await someone(); await mg.as(J.u('mg'), J.t); const au = await someone();
                    if (method === 'paypal') await f('"Account Name" as it stands', async () => { const h = await mg.page.goto(at(J.t, '/management/settings/distribution')); await idle(mg.page); await mg.page.locator('#payments-button').click(); await idle(mg.page); const b = mg.page.getByRole('textbox', {name: 'Account Name', exact: true}); const was = await b.inputValue(); if (!was) { await b.fill('test'); await mg.page.locator('#payments').getByRole('button', {name: 'Save', exact: true}).click(); await idle(mg.page); } await mg.snap(`${method}-settings`); return {status: h.status(), was}; });
                    const S = {paid: await submission(J, 'paid', {who: [['a2', 'author']], galleys: PROD.galleys}), waived: await submission(J, 'waived', {who: [['a2', 'author']], galleys: PROD.galleys})};
                    for (const k of Object.keys(S)) await f(`requested, ${k}`, () => mg.request(J.t, S[k].id, `${method}-request-${k}`));
                    const see = async (w, label) => { const o = {}; for (const k of ['au', 'a2']) { await au.as(J.u(k), J.t); o[k] = (await au.tasks(J.t, `${method}-${label}-${k}-tasks`, {author: true})).map((r) => r.replace(J.t, '')); if (w) for (const s of Object.keys(S)) { o[`${k} presses ${s}`] = await au.pressTask(S[s].title, `${method}-${label}-${k}-${s}`); await au.tasks(J.t, `${method}-${label}-${k}-tasks-again`, {author: true}); } } return o; };
                    await f('tasks before', () => see(false, 'before'));
                    for (const [k, option] of [['paid', 'Paid'], ['waived', 'Waived']]) await f(`"${option}" saved`, async () => { await mg.open(J.t, S[k].id, `${method}-${k}-wf`); const o = await mg.save(option, `${method}-${k}`); return [o.answer, o.saved, o.now]; });
                    await f('tasks after', () => see(true, 'after'));
                    if (method === 'manual') {
                        await f('notified again', async () => { const since = new Date(); const o = {}; for (const k of Object.keys(S)) { await au.as(J.u('au'), J.t); await au.tasks(J.t, `${method}-again-tasks`, {author: true}); await au.pressTask(S[k].title, `${method}-again-${k}`); o[k] = await au.notify(`${method}-again-${k}-sent`); } await sleep(4000); o.mail = await app.mail.count({to: `${J.u('pc')}@mail.test`, subject: 'Manual Payment Notification', since}).catch((e) => flat(e.message, 100)); o.stored = rows(J).length; return o; });
                        await f('the menu after', async () => ({paid: await mg.fresh(J.t, S.paid.id, `${method}-menu-paid`), waived: await mg.fresh(J.t, S.waived.id, `${method}-menu-waived`), list: (await mg.list(J.t, `${method}-list`))?.rows}));
                    }
                    for (const k of Object.keys(S)) await f(`${k}, published`, async () => { const o = await mg.publish(J.t, S[k].id, `${method}-publish-${k}`, {confirm: 'Publish'}); return {published: o.published, status: o.status, after: o.after}; });
                    await f('tasks after publishing', () => see(false, 'published'));
                }
            }

            // ================================================================ more
            if (part === 'more') {
                const J = await context('more', {payments: pay(), ...ISSUES}, [['ma', ['manager', 'author'], 'Mina', 'Both']]);
                const S = {own: await submission(J, 'own', {submitter: 'ma'}), sched: await submission(J, 'sched', PROD), unsched: await submission(J, 'unsched', PROD), unpub: await submission(J, 'unpub', PROD), open: await submission(J, 'open', PROD)};
                const mg = await someone(); await mg.as(J.u('mg'), J.t); const se = await someone(); await se.as(J.u('se'), J.t);
                const {IssuesScreen} = require(path.join(app.suiteDir, 'pages', 'PublishSchedulePages.js'));
                const state = async (id, label) => { const h = await mg.open(J.t, id, label, {key: 'publication_titleAbstract'}); const s = flat(await mg.page.locator('[role="dialog"]:visible').first().innerText(), 4000); const r = await fetch(at(J.t, `/article/view/${id}`)); return {status: (s.match(/Status: \w+/) || [])[0], left: h.leftToRight, right: (await mg.page.locator('[data-cy="workflow-controls-right"]').getByRole('button').allInnerTexts()).map((x) => flat(x)), articlePageForAVisitor: r.status}; };
                const save = async (p, id, option, label) => { await p.open(J.t, id, `${label}-wf`); const o = await p.save(option, label); return [o.answer, o.saved, o.now]; };
                await step('a manager who is only the Author records the fee', async () => { const p = await someone(); await p.as(J.u('ma'), J.t); const o = {}; for (const option of ['Waived', 'Paid']) { o[option] = await save(p, S.own.id, option, `own-${option}`); o[`${option}, reloaded`] = await p.fresh(J.t, S.own.id, `own-${option}-again`); o[`${option}, list`] = (await mg.list(J.t, `own-${option}-list`))?.rows; } return o; });
                for (const k of ['sched', 'unsched']) await step(`${k}: paid, scheduled, then "Unpaid"`, async () => ({paid: await save(mg, S[k].id, 'Paid', `${k}-paid`), scheduled: (await mg.publish(J.t, S[k].id, `${k}-window`, {issue: 'Vol. 1 No. 2', confirm: 'Schedule For Publication'})).status, unpaid: await save(mg, S[k].id, 'Unpaid', `${k}-unpaid`), now: await state(S[k].id, `${k}-state`)}));
                await step('unsched: "Unschedule", then the publish button', async () => { await mg.open(J.t, S.unsched.id, 'unsched-wf', {key: 'publication_titleAbstract'}); const right = mg.page.locator('[data-cy="workflow-controls-right"]'); await right.getByRole('button', {name: 'Unschedule', exact: true}).click(); await sleep(700); await mg.page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Unschedule', exact: true}).last().click(); await idle(mg.page); await sleep(1200); const w = await mg.publish(J.t, S.unsched.id, 'unsched-again'); return {offered: w.offered, first: w.first, lines: w.lines, buttons: w.buttons}; });
                await step('sched: its issue published with the fee "Unpaid"', async () => { await new IssuesScreen(mg.page, J.t).publish('Vol. 1 No. 2'); await mg.snap('sched-issue-published'); return {...await state(S.sched.id, 'sched-live'), menu: await mg.fresh(J.t, S.sched.id, 'sched-live-menu')}; });
                await step('unpub: published, "Unpaid", "Unpublish", then the publish button', async () => { const o = {paid: await save(mg, S.unpub.id, 'Paid', 'unpub-paid')}; o.published = (await mg.publish(J.t, S.unpub.id, 'unpub-window', {confirm: 'Publish'})).status; o.unpaid = await save(mg, S.unpub.id, 'Unpaid', 'unpub-unpaid'); o.now = await state(S.unpub.id, 'unpub-state'); await mg.wf(J.t).unpublish(); await idle(mg.page); await sleep(900); const w = await mg.publish(J.t, S.unpub.id, 'unpub-again'); o.again = {offered: w.offered, first: w.first, lines: w.lines, buttons: w.buttons}; return o; });
                await step('open: "Unpaid" saved by the Section Editor while the manager\'s publish window offers "Publish"', async () => {
                    const o = {waived: await save(mg, S.open.id, 'Waived', 'open-waived')}; await mg.publish(J.t, S.open.id, 'open-first'); await mg.open(J.t, S.open.id, 'open-wf', {key: 'publication_titleAbstract'}); const page = mg.page;
                    await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Schedule For Publication', exact: true}).click(); const m = page.locator('.pkpWorkflow__publishModal').first(); await m.waitFor({timeout: T}); await idle(page); o.window = flat(await m.innerText());
                    o.unpaid = await save(se, S.open.id, 'Unpaid', 'open-unpaid'); const w = page.waitForResponse((r) => /\/publish/.test(r.url()), {timeout: T}).then(async (r) => `${r.status()} ${flat(await r.text(), 200)}`).catch(() => null);
                    await m.getByRole('button', {name: 'Publish', exact: true}).click(); o.answer = await w; await idle(page); await sleep(1200); const s = await mg.snap('open-pressed'); o.notices = s.notices; o.dialogs = mg.dialogs.splice(0); o.text = flat(await page.locator('[role="dialog"]:visible').last().innerText(), 500); o.now = await state(S.open.id, 'open-state'); return o;
                });
            }

            // ================================================================ online
            if (part === 'online') {
                const J = await context('online', {payments: {currency: 'USD', paymentPluginName: 'PaypalPayment', publicationFee: 50}, ...ISSUES}, [['a2', 'author', 'Bea', 'Coauthor']]);
                const mg = await someone(); await mg.as(J.u('mg'), J.t); const au = await someone();
                await step('"Account Name" filled', async () => { await mg.page.goto(at(J.t, '/management/settings/distribution')); await idle(mg.page); await mg.page.locator('#payments-button').click(); await idle(mg.page); await mg.page.getByRole('textbox', {name: 'Account Name', exact: true}).fill('test'); await mg.page.locator('#payments').getByRole('button', {name: 'Save', exact: true}).click(); await idle(mg.page); await mg.snap('settings'); return true; });
                const S = {done: await submission(J, 'done', {who: [['a2', 'author']], galleys: PROD.galleys}), left: await submission(J, 'left', {who: [['a2', 'author']]})};
                for (const k of Object.keys(S)) await step(`requested, ${k}`, () => mg.request(J.t, S[k].id, `request-${k}`));
                const see = async (label) => { const o = {}; for (const k of ['au', 'a2']) { await au.as(J.u(k), J.t); o[k] = (await au.tasks(J.t, `${label}-${k}-tasks`, {author: true})).map((r) => r.replace(J.t, '')); } return o; };
                await step('tasks before', () => see('before'));
                await step('completed', async () => { await au.as(J.u('au'), J.t); await au.tasks(J.t, 'press-tasks', {author: true}); const t = await au.pressTask(S.done.title, 'pressed'); const id = (t.url.match(/pay\/(\d+)/) || [])[1]; const r = cli(app, FULFIL, [id]); const f = JSON.parse(r.stdout.trim().split('\n').pop()); return {fulfilled: f.fulfilled, threw: f.threw, requestStillThere: f['queued payment still there']}; });
                await step('tasks after', () => see('after'));
                await step('the menu, the list, the publish window', async () => { const chosen = await mg.fresh(J.t, S.done.id, 'menu'); const w = await mg.publish(J.t, S.done.id, 'window'); return {chosen, list: (await mg.list(J.t, 'list'))?.rows, feeLine: w.feeLine, buttons: w.buttons}; });
            }

            // ================================================================ omp, ops
            if (part === 'omp' || part === 'ops') {
                const isOMP = part === 'omp';
                const J = await context(part, isOMP ? {payments: {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: INSTR}} : {}, isOMP ? [['ed', 'editor', 'Edda', 'Editor'], ['ce', 'copyeditor', 'Cora', 'Copy']] : []);
                const S = isOMP ? {submission: await submission(J, 'submission', {who: [['ce', 'copyeditor']]}), production: await submission(J, 'production', {decisions: ['skipExternalReview', 'sendToProduction'], who: [['ce', 'copyeditor']]})} : {production: await submission(J, 'production')};
                const p = await someone();
                for (const k of ['mg', ...(isOMP ? ['ed', 'ce'] : []), 'se', 'admin', 'au']) await step(k, async () => { await p.as(k === 'admin' ? 'admin' : J.u(k), J.t); const o = {}; for (const s of Object.keys(S)) { const h = await p.open(J.t, S[s].id, `${k}-${s}`, {author: k === 'au'}); o[s] = {left: h.leftToRight, payments: h.payments}; } return o; });
                await step('the publish window', async () => { await p.as(J.u('mg'), J.t); await p.open(J.t, S.production.id, 'publish-wf', {key: 'publication_titleAbstract'}); await p.page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: isOMP ? 'Publish' : 'Post', exact: true}).first().click(); await idle(p.page); await p.page.locator('.pkpWorkflow__publishModal').first().waitFor({timeout: T}); await sleep(600); const s = await p.snap('publish-window'); return flat((s.text || {}).dialog, 400); });
                await step('the "Payments" address', async () => { const r = await p.page.goto(at(J.t, '/payments')); await idle(p.page).catch(() => {}); const s = await p.snap('payments-address'); return {status: r.status(), title: s.title}; });
            }
        } finally { for (const p of people) await p.close().catch(() => {}); }
    } } finally { await give(); }
});
