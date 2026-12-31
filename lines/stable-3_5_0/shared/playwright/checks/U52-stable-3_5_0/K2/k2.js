// U52 on stable-3_5_0, claim check chunk K2: the journal's "Payments" page ("Payment Types" and the list of payments), the APC in force,
// the fees shown in advance, the merged payer (spec lines/stable-3_5_0/docs/specs/U52-payments-and-apcs.md: Fields, "Payment Types" and the
// list; Rules 4 to 7a, 17; Settings 6 to 8; register A1 A4 A7 A9 A11 A13).
//
// One script, no state file: every part seeds its own scratch contexts (tag prefix u52cb<part>). PART= one or more, comma separated:
//   types   OJS  Fields, Rule 4, A4: the empty tab, amounts at both ends of each shape, two boxes refused at once, each box refused, Enter
//   made    OJS  Fields, Settings 6 to 8: the tab and the empty list on a journal made on "Create Journal"
//   unsaved OJS  Rule 4a: every way out with a box changed (other tabs, side menu, reload, Back; caret in and out; "Cancel" and "OK"),
//                after a save, after a refusal; Settings › Distribution › "Payments" as the control
//   pub     OJS  Rule 5: the publish window and the menu in force and at each way out, on a fee never requested, requested and waived;
//                a workflow left open while the amount is removed
//   pages   OJS  Rules 6, 7, A1, A7: every fee set; the public pages as visitor, Reader and Author, the Author's wizard to "Submission
//                complete", the "Full Issue" link; then other amounts and none
//   list    OJS  Rule 17: three records on a journal showing two rows a page; amounts with decimals; another journal's list
//   many    OJS  Rule 17: 26 records on a journal with the 25 rows a page every journal arrives with; the box "Items per page"
//   online  OJS  Rule 17, A13's neighbours, A11: an article, an issue, a subscription and the APC paid online (the payment pages on screen, then
//                PayPal's return run from PHP with fulfil.php beside this script), the list; the article's buyer merged; an article at 1000000
//   merge   OJS  A11: a "Paid" payer with a subscription merged by the Journal Manager; the saver of a waiver merged
//   signout OJS  A9: the membership and the two subscription purchase addresses signed out; signed in with payments not set up
//   asserts OJS  A13's last sentence: the membership page on a server of the script's own with PHP's assertions on (zend.assertions=1, read
//                from an ini file through PHP_INI_SCAN_DIR), the fleet's server as the control
//   omp     OMP  A11, A13: a file sale completed from PHP, the buyer merged, the file's link pressed again; "/payments" on a press
// main's kept scripts cover the other lines and run on this version too: shared/playwright/checks/U52/K2/k2.js (PHASES=seed,types,unsaved,
// roles,force,off,list,merged,merge2,reader,member,pk on ojs, in that order; ctl on omp and ops; its phase `fees` and its publish reads stop
// on this version: parts `pages` and `pub` here take their place) and U52/I27C/i27c.js.
//
// Each part twice, PROBE_RUN=s1 then s2, one app per call:
//   PART=types,made PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U52-stable-3_5_0 PROBE_AGENT=ccK2 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U52-stable-3_5_0/K2/k2.js
// Facts: k2-<part>-facts-<run>-<app>.json; each screen <part>-<label>-<run>-<app>.json / .png. Records, asserts nothing.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, cli, outFile, ownServer} = require('../../../probe');
const {JournalPaymentsPage, PaymentSettingsTab, WorkflowPaymentsMenu} = require('../../../pages/PaymentsPages.js');
const {UsersListPage, MergeUserWindow} = require('../../../pages/UsersManagementPages.js');
const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');

const ALL = {ojs: ['types', 'made', 'unsaved', 'pub', 'pages', 'list', 'many', 'online', 'merge', 'signout', 'asserts'], omp: ['omp'], ops: []};
const T = 45_000;
const INSTR = 'Pay by bank transfer to account 222.\nQuote your reference.';
const FULFIL = path.join(__dirname, 'fulfil.php');
const APC = 'Article Processing Charge', ISSUE = 'Purchase Issue', ARTICLE = 'Purchase Article', MEMBER = 'Association Membership';
const FIELD = {[APC]: 'publicationFee', [ISSUE]: 'purchaseIssueFee', [ARTICLE]: 'purchaseArticleFee', [MEMBER]: 'membershipFee'};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    const parts = (process.env.PART ? process.env.PART.split(',') : ALL[app.name]).filter((p) => ALL[app.name].includes(p));
    const at = (ctx, p) => app.url(`/index.php/${ctx}${p}`);
    const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

    for (const part of parts) {
        const fact = (k, v) => { record(`k2-${part}-facts`, {[k]: v}, {merge: true}); console.log(`[${app.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 1200)); };
        const people = [];

        async function someone(on = app) {
            const {page, close} = await launch(on);
            const P = {page, close, who: 'visitor', dialogs: [], answer: 'accept'};
            people.push(P);
            page.on('dialog', async (d) => {
                P.dialogs.push(`${d.type()}: ${d.message()} → ${P.answer}`);
                await (P.answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
            });
            P.snap = async (label, extra = {}) => {
                const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300)}));
                record(`${part}-${label}`, {...s, ...extra, who: P.who});
                await shot(page, `${part}-${label}`).catch(() => {});
                return s;
            };
            P.as = async (user, ctx) => { await signIn(page, user, ctx ? {contextPath: ctx} : undefined); await idle(page).catch(() => {}); P.who = user; };
            P.out = async () => { await signOut(page).catch(() => {}); P.who = 'visitor'; };
            const chained = async (fn) => {
                const chain = [];
                const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.request().method()} ${rel(r.url())}`); } catch { /* a closed frame */ } };
                page.on('response', on);
                try { await fn(); } finally { page.off('response', on); }
                return chain;
            };
            /** A public page as data: heading, table, links, and every text that names an amount, a fee or a membership. */
            P.front = () => page.evaluate(() => {
                const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
                const vis = (e) => e.getClientRects().length > 0;
                const text = t(document.body.innerText);
                const hits = [];
                for (const m of text.matchAll(/\b(?:USD|EUR)\b|\bfees?\b|processing charge|membership|\bpolicies\b|\bpurchase\b/ig)) hits.push(text.slice(Math.max(0, m.index - 45), m.index + m[0].length + 25));
                const main = document.querySelector('.pkp_structure_main') || document.body;
                return {
                    url: location.pathname + location.search, title: document.title,
                    h1: [...main.querySelectorAll('h1')].map((e) => t(e.innerText)),
                    rows: [...main.querySelectorAll('table tr')].filter(vis).map((tr) => [...tr.children].map((c) => t(c.innerText))).slice(0, 20),
                    galleys: [...main.querySelectorAll('a.obj_galley_link, a[class*=galley]')].filter(vis).map((a) => t(a.innerText)),
                    notify: ([...main.querySelectorAll('a')].map((a) => a.getAttribute('href') || '').find((h) => /\/notify\/\d+/.test(h)) || '').replace(/^.*\/notify\//, '') || null,
                    hits, bodyLength: document.body.innerHTML.length, text: t(main.innerText).slice(0, 500),
                };
            }).catch((e) => ({err: flat(e.message, 200)}));
            P.land = async (url, label) => {
                const chain = await chained(async () => { await page.goto(url).catch(() => {}); await idle(page).catch(() => {}); });
                await P.snap(label);
                return {...await P.front(), chain};
            };
            P.press = async (locator, label) => {
                if (!(await locator.count())) { await P.snap(`${label}-absent`); return {absent: true, url: rel(page.url())}; }
                await loc(page, label, locator.first());
                const chain = await chained(async () => { await Promise.all([page.waitForNavigation({timeout: T}).catch(() => null), locator.first().click()]); await idle(page).catch(() => {}); });
                await P.snap(label);
                return {...await P.front(), chain};
            };

            // ------------------------------------------------------------ the "Payments" page
            const jp = (ctx) => new JournalPaymentsPage(page, ctx);
            P.types = async (ctx) => { const pp = jp(ctx); await page.goto(at(ctx, '/payments')); await idle(page); return pp.showPaymentTypes(); };
            const readTypes = () => page.locator('#paymentTypesForm').evaluate((f) => {
                const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
                const vis = (e) => e.getClientRects().length > 0;
                return {
                    values: Object.fromEntries([...f.querySelectorAll('input:not([type=hidden])')].map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.value])),
                    labels: Object.fromEntries([...f.querySelectorAll('input:not([type=hidden])')].map((i) => [i.name, t((f.querySelector(`label[for="${i.id}"]`) || i.closest('label') || {}).innerText)])),
                    required: [...f.querySelectorAll('[required], [aria-required=true]')].map((i) => i.name),
                    top: [...f.querySelectorAll('.notifyFormError')].filter(vis).map((e) => t(e.innerText)),
                    text: f.innerText.split('\n').map(t).filter(Boolean),
                };
            }).catch((e) => ({err: flat(e.message, 200)}));
            P.readTypes = readTypes;
            /** Fill the named boxes ("only" true or false for the check box), press "Save", read at once and after a reload. */
            P.saveTypes = async (ctx, values, label, {fresh = true, reload = true, enter = false} = {}) => {
                const tab = fresh ? await P.types(ctx) : jp(ctx).paymentTypesTab();
                for (const [k, v] of Object.entries(values)) { if (k === 'only') await tab.form().locator('input[name=restrictOnlyPdf]').setChecked(v); else await tab.type(k, v); }
                const w = page.waitForResponse((r) => /savePaymentTypes/.test(r.url()), {timeout: enter ? 6000 : T}).then((r) => r.status()).catch(() => 'no request');
                if (enter) await tab.box(APC).press('Enter'); else await tab.form().getByRole('button', {name: 'Save', exact: true}).click();
                const status = await w;
                const saved = await tab.savedNotice().first().waitFor({timeout: 2500}).then(() => true).catch(() => false);
                await idle(page).catch(() => {});
                const same = await readTypes();
                await P.snap(label, {types: same});
                const o = {status, notice: saved, top: same.top, labels: same.labels, now: same.values};
                if (reload) { await P.types(ctx); const r = await readTypes(); o.reloaded = r.values; o.reloadedLabels = r.labels; }
                return o;
            };
            const readList = () => page.locator('#subscriptionsTabs .pkp_controllers_grid:visible').last().evaluate((g) => {
                const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
                const vis = (e) => e.getClientRects().length > 0;
                return {
                    columns: [...g.querySelectorAll('thead th')].filter(vis).map((e) => t(e.innerText)).filter(Boolean),
                    rows: [...g.querySelectorAll('tbody tr')].filter(vis).map((r) => [...r.children].map((c) => t(c.innerText))).filter((r) => r.length),
                    links: [...g.querySelectorAll('a, button')].filter(vis).map((a) => t(a.innerText || a.title)),
                    paging: t((g.querySelector('.gridPaging') || {}).innerText),
                };
            }, null, {timeout: 6000}).catch(() => null);
            P.list = async (ctx, label) => {
                await page.goto(at(ctx, '/payments')); await idle(page);
                await page.locator('#subscriptionsTabs a[name="payments"]').first().click(); await idle(page); await sleep(900); await idle(page);
                const o = await readList() || {noGrid: flat(await page.locator('#subscriptionsTabs [role=tabpanel]:visible').first().innerText().catch(() => null), 200)};
                await P.snap(label, {list: o});
                return o;
            };
            P.readList = readList;
            // the box "Items per page" under the list: what it offers, what choosing n shows, and whether a reload keeps it
            P.perPage = async (ctx, n, label) => {
                const box = page.locator('#subscriptionsTabs .gridPaging:visible select.itemsPerPage').last();
                const short = (l) => l && l.rows && {rows: l.rows.length, last: l.rows[l.rows.length - 1], paging: l.paging, links: l.links};
                const o = {offers: await box.locator('option').allInnerTexts(), was: await box.inputValue()};
                if (!o.offers.includes(String(n))) return {...o, chosen: 'not offered'};
                await box.selectOption(String(n)); await idle(page); await sleep(1500); await idle(page);
                const l = await readList(); await P.snap(label, {list: l}); o.chosen = short(l);
                o.reloaded = short(await P.list(ctx, `${label}-reloaded`)); return o;
            };
            P.settings = async (ctx, label, fn) => {
                const tab = new PaymentSettingsTab(page, ctx);
                await tab.goto(); await idle(page);
                await fn(tab, page.locator('#payments'));
                const w = page.waitForResponse((r) => /\/_payments/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).then((r) => r.status()).catch(() => null);
                await page.locator('#payments').getByRole('button', {name: 'Save', exact: true}).click();
                const status = await w; await idle(page); await P.snap(label);
                return status;
            };

            // ------------------------------------------------------------ the workflow
            P.workflow = async (ctx, id, label, key) => {
                await page.goto(at(ctx, `/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`)); await idle(page);
                await page.getByRole('button', {name: 'Activity Log', exact: true}).first().waitFor({timeout: T}).catch(() => {});
                await idle(page); await sleep(500);
                await P.snap(label);
                const err = page.getByRole('dialog').filter({hasText: /^\s*Error/}).last();
                const o = {menu: await page.locator('.pkpWorkflow__submissionPayments > button').count()};
                if (await err.count()) { o.errorWindow = flat(await err.innerText()); await err.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(900); }
                return o;
            };
            P.fee = async (ctx, id, option, label) => {
                await P.workflow(ctx, id, `${label}-workflow`);
                const m = new WorkflowPaymentsMenu(page);
                await m.saveOption(option);
                await P.snap(label);
                return true;
            };
            /** The publish window, read and never confirmed. */
            P.publish = async (ctx, id, label) => {
                const wf = await P.workflow(ctx, id, `${label}-workflow`, 'publication_titleAbstract');
                const b = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Schedule For Publication', exact: true}).first();
                if (!(await b.count())) return {...wf, noButton: true};
                await b.click(); await idle(page); await sleep(1000);
                const w = page.locator('[role="dialog"]:visible').last();
                const sel = w.locator('select[name="issueId"]');
                if (await sel.count()) {
                    await sel.selectOption(await sel.locator('option').filter({hasText: 'Vol. 1 No. 1'}).first().getAttribute('value'));
                    await w.getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(2000); await idle(page);
                }
                const last = page.locator('[role="dialog"]:visible').last();
                const text = flat(await last.innerText().catch(() => null), 900);
                const s = await P.snap(label);
                return {...wf, feeLine: /Publication Fee not paid/.test(text || ''), met: /All publication requirements have been met/.test(text || ''), buttons: (await last.getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x)).filter(Boolean), text, notices: s.notices};
            };
            /** The first page a decision opens on, left unrecorded; or the whole decision with the fee requested. */
            P.decision = async (ctx, id, button, label, {recordIt = false} = {}) => {
                await P.workflow(ctx, id, `${label}-workflow`);
                await page.getByRole('button', {name: button, exact: true}).first().click();
                await page.waitForURL(/\/decision\//, {timeout: T}).catch(() => {}); await idle(page); await sleep(600);
                const h1 = flat(await page.locator('main h1').first().innerText().catch(() => null));
                await P.snap(label);
                if (!recordIt) return h1;
                const rec = page.getByRole('button', {name: 'Record Decision', exact: true});
                for (let i = 0; i < 7 && !(await rec.isVisible().catch(() => false)); i++) {
                    await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(page);
                    await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await sleep(400);
                }
                const w = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).then((r) => r.status()).catch(() => null);
                await rec.click(); const status = await w; await idle(page);
                return {h1, status};
            };
            P.merge = async (ctx, from, into, label) => {
                const users = new UsersListPage(page, ctx);
                await users.goto(); await idle(page);
                await users.row(`${from}@mail.test`).first().getByRole('button').last().click();
                await page.getByRole('menuitem').first().waitFor({timeout: T});
                await page.getByRole('menuitem', {name: 'Merge user', exact: true}).click();
                const w = new MergeUserWindow(page);
                await w.expectOpen(); await w.mergeInto(`${into}@mail.test`);
                const text = flat(await w.confirmDialog.innerText()); await P.snap(`${label}-confirm`);
                const status = (await w.confirm()).status(); await idle(page); await sleep(1200);
                await P.snap(label);
                return {text, status};
            };
            return P;
        }

        const U = (t, k, role, g, f) => ({username: `${t}${k}`, roles: [role], givenName: g, familyName: f});
        const pay = (more = {}) => ({currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: INSTR, ...more});
        const journal = async (name, payments, more = {}, extra = []) => {
            const t = tag(`u52cb${name}`);
            const pc = `${t}pc@mail.test`;
            const r = await app.api.createContext({tag: t, context: {name: `U52 ${name} ${t}`, acronym: 'KTB', contactName: 'Pat Principal', contactEmail: pc},
                users: [U(t, 'mg', 'manager', 'Maya', 'Manager'), U(t, 'sm', 'subscriptionManager', 'Sami', 'Subscriptions'), U(t, 'se', 'sectionEditor', 'Sena', 'Section'), U(t, 'au', 'author', 'Alex', 'Author'),
                    U(t, 'rd', 'reader', 'Rosa', 'Reader'), ...extra.map((e) => U(t, ...e))], ...(payments ? {payments} : {}), ...(typeof more === 'function' ? more(t) : more)});
            note(`K2 [${app.name}] ${part}: scratch context ${t}`);
            return {t, pc, u: (k) => `${t}${k}`, issues: r.issues};
        };
        const submission = (J, key, body = {}, submitter = 'au') => app.api.createSubmission({tag: `${J.t}${key}`, context: J.t, submitter: J.u(submitter), title: `Tidal ${key} ${J.t}`, participants: [{username: J.u('se'), role: 'sectionEditor'}], ...body});
        const step = async (k, fn) => { try { const v = await fn(); if (v !== undefined) fact(k, v); return v; } catch (e) { fact(`${k} FAILED`, flat(e.stack || e.message, 900)); if (people.length) await people[people.length - 1].snap(`zz-${k.replace(/\W+/g, '-')}`).catch(() => {}); return null; } };
        const fulfil = (id) => { const r = cli(app, FULFIL, [String(id)]); try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch { return {code: r.code, out: flat(r.stdout, 300), err: flat(r.stderr, 300)}; } };
        const issue = {volume: 1, number: 1, year: 2026};
        const PROD = {decisions: ['skipExternalReview', 'sendToProduction'], galleys: [{label: 'PDF', file: 'article.pdf'}]};

        try {
            // ================================================================ types
            if (part === 'types') {
                const J = await journal('types', null);
                const p = await someone(); await p.as(J.u('mg'), J.t);
                await step('the empty tab', async () => { await p.types(J.t); await p.snap('empty'); return p.readTypes(); });
                for (const v of ['0.5', '.5', '5.', ' 7 ', '+7', '1000000.25', '10.555', '0.001', '-0', '0.0', '1,000', '5 USD', '1e400', '5-']) {
                    await step(`APC "${v}"`, async () => { const o = await p.saveTypes(J.t, {[APC]: v}, `amount-${v.replace(/\W/g, (c) => c.charCodeAt(0).toString(16))}`); return {status: o.status, notice: o.notice, top: o.top, label: o.labels.publicationFee, now: o.now.publicationFee, reloaded: o.reloaded.publicationFee}; });
                    await p.saveTypes(J.t, {[APC]: ''}, 'cleared', {reload: false});
                }
                fact('every box', await p.saveTypes(J.t, {[APC]: '50', [ISSUE]: '7', [ARTICLE]: '5', only: true, [MEMBER]: '20'}, 'every-box'));
                for (const k of [ISSUE, ARTICLE, MEMBER]) fact(`"${k}" refused`, await p.saveTypes(J.t, {[k]: 'abc', only: false}, `refused-${FIELD[k]}`));
                fact('two refused', await p.saveTypes(J.t, {[APC]: 'abc', [ARTICLE]: '-1', [ISSUE]: '8'}, 'refused-two'));
                await step('refused, then corrected on the same form', async () => {
                    const a = await p.saveTypes(J.t, {[APC]: 'abc'}, 'refused-then', {reload: false});
                    const b = await p.saveTypes(J.t, {[APC]: '60'}, 'corrected', {fresh: false, reload: false});
                    const again = await p.readTypes(); await p.types(J.t); return {a: a.labels, b, again: again.labels, reloaded: (await p.readTypes()).values};
                });
                fact('Enter in a box', await p.saveTypes(J.t, {[APC]: '61'}, 'enter', {enter: true}));
                fact('dialogs', p.dialogs);
            }

            // ================================================================ made
            if (part === 'made') {
                const c = tag('u52cbmade');
                const p = await someone(); await p.as('admin');
                await step('created', async () => {
                    const h = new HostedJournalsPage(p.page, {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'});
                    await h.goto(); const f = await h.openCreate();
                    await f.type(f.title(), `Made ${c}`); await f.type(f.initials(), 'KMB'); await f.type(f.path, c); await f.country.selectOption('CA');
                    await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${c}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check();
                    const r = await f.pressSave(); await idle(p.page); await sleep(1500); return r.status();
                });
                await step('Payment Types', async () => { await p.types(c); await p.snap('types'); return p.readTypes(); });
                await step('list', () => p.list(c, 'list'));
                fact('saved', await p.saveTypes(c, {[APC]: '50'}, 'saved'));
            }

            // ================================================================ unsaved
            if (part === 'unsaved') {
                const J = await journal('unsaved', pay({publicationFee: 50}));
                const p = await someone(); await p.as(J.u('mg'), J.t);
                const page = p.page;
                const tabNow = async () => flat(await page.locator('#subscriptionsTabs > ul li[aria-selected=true]').first().innerText().catch(() => null));
                const press = async (name) => { await page.locator('#subscriptionsTabs > ul').getByText(name, {exact: true}).first().click(); await sleep(1200); await idle(page).catch(() => {}); };
                const change = async (how) => {
                    const tab = await p.types(J.t);
                    if (how === 'box') await tab.form().locator('input[name=restrictOnlyPdf]').check();
                    else { await tab.box(APC).click(); await page.keyboard.press('End'); await page.keyboard.type('5'); if (how === 'out') await tab.box(APC).blur(); if (how === 'back') await page.keyboard.press('Backspace'); }
                };
                const value = async () => (await p.readTypes()).values;
                const stored = async () => { p.answer = 'accept'; await p.types(J.t); return (await p.readTypes()).values; };
                for (const how of ['in', 'out', 'box', 'back']) for (const answer of ['dismiss', 'accept']) await step(`tab "Payments", changed ${how}, ${answer}`, async () => {
                    await change(how); const n = p.dialogs.length; p.answer = answer; await press('Payments');
                    await p.snap(`tab-${how}-${answer}`);
                    return {dialogs: p.dialogs.slice(n), tab: await tabNow(), box: await value(), stored: await stored()};
                });
                for (const name of ['Subscription Types', 'Subscription Policies', 'Individual Subscriptions']) await step(`tab "${name}"`, async () => { await change('out'); const n = p.dialogs.length; p.answer = 'accept'; await press(name); return {dialogs: p.dialogs.slice(n), tab: await tabNow(), stored: await stored()}; });
                const outs = {
                    'side menu "Issues"': () => page.getByRole('link', {name: 'Issues', exact: true}).first().click(),
                    reload: () => page.reload(),
                    'browser Back': () => page.goBack(),
                };
                for (const [k, go] of Object.entries(outs)) for (const how of ['in', 'out']) for (const answer of ['dismiss', 'accept']) await step(`${k}, caret ${how}, ${answer}`, async () => {
                    p.answer = 'accept';
                    await page.goto(at(J.t, '/management/settings/distribution')); await idle(page);
                    await new JournalPaymentsPage(page, J.t).openFromSideMenu(); await new JournalPaymentsPage(page, J.t).showPaymentTypes();
                    const box = page.locator('#paymentTypesForm input[name=publicationFee]'); await box.click(); await page.keyboard.press('End'); await page.keyboard.type('5'); if (how === 'out') await box.blur();
                    const n = p.dialogs.length; p.answer = answer;
                    await Promise.race([go().catch(() => {}), sleep(6000)]); await sleep(1500); await idle(page).catch(() => {});
                    const o = {dialogs: p.dialogs.slice(n), url: rel(page.url())};
                    if (answer === 'dismiss') o.box = (await value() || {}).publicationFee;
                    await p.snap(`${k.replace(/\W+/g, '-')}-${how}-${answer}`);
                    o.stored = (await stored()).publicationFee; return o;
                });
                await step('after a save, no question', async () => { await p.saveTypes(J.t, {[APC]: '50'}, 'after-save', {reload: false}); const n = p.dialogs.length; p.answer = 'accept'; await press('Payments'); const a = p.dialogs.slice(n); await p.saveTypes(J.t, {[APC]: '50'}, 'after-save-2', {reload: false}); const m = p.dialogs.length; await page.getByRole('link', {name: 'Issues', exact: true}).first().click(); await idle(page); return {tab: a, leave: p.dialogs.slice(m), url: rel(page.url())}; });
                await step('after a refusal', async () => { await p.saveTypes(J.t, {[APC]: 'abc'}, 'after-refusal', {reload: false}); const n = p.dialogs.length; p.answer = 'accept'; await press('Payments'); const o = {tab: p.dialogs.slice(n), on: await tabNow()}; await p.saveTypes(J.t, {[APC]: 'abc'}, 'after-refusal-2', {reload: false}); const m = p.dialogs.length; await page.getByRole('link', {name: 'Issues', exact: true}).first().click(); await sleep(1500); await idle(page); return {...o, leave: p.dialogs.slice(m), url: rel(page.url()), stored: (await stored()).publicationFee}; });
                await step('after a refusal, one more change', async () => { await p.saveTypes(J.t, {[APC]: 'abc'}, 'after-refusal-3', {reload: false}); const box = page.locator('#paymentTypesForm input[name=membershipFee]'); await box.fill('9'); await box.blur(); const n = p.dialogs.length; p.answer = 'dismiss'; await press('Payments'); const o = {tab: p.dialogs.slice(n), on: await tabNow()}; p.answer = 'accept'; return o; });
                await step('Settings › Distribution › "Payments" asks nothing', async () => {
                    p.answer = 'accept'; const s = new PaymentSettingsTab(page, J.t); await page.goto(at(J.t, '/manageIssues')); await idle(page); await s.goto(); await s.instructionsBox().click(); await page.keyboard.type('More. ');
                    const n = p.dialogs.length; p.answer = 'accept'; await page.getByRole('tab', {name: 'License', exact: true}).first().click().catch(() => {}); await sleep(800); const a = p.dialogs.slice(n);
                    await page.getByRole('link', {name: 'Issues', exact: true}).first().click(); await sleep(1500); await idle(page);
                    const o = {tab: a, leave: p.dialogs.slice(n), url: rel(page.url())}; await s.goto(); return {...o, stored: flat(await s.instructionsBox().inputValue())};
                });
            }

            // ================================================================ pub
            if (part === 'pub') {
                const J = await journal('pub', pay({publicationFee: 50}), {issues: [{...issue, published: false}]});
                const N = await submission(J, 'never', PROD);
                const W = await submission(J, 'waived', PROD);
                const Q = await submission(J, 'asked', {galleys: PROD.galleys});
                const S = await submission(J, 'open', {});
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                const se = await someone(); await se.as(J.u('se'), J.t);
                await step('requested', () => se.decision(J.t, Q.submissionId, 'Accept and Skip Review', 'asked-request', {recordIt: true}));
                await step('waived', () => mg.fee(J.t, W.submissionId, 'Waived', 'waived-saved'));
                const read = (k) => step(k, async () => {
                    const o = {};
                    for (const [n, s] of [['never', N], ['asked', Q], ['waived', W]]) { const r = await mg.publish(J.t, s.submissionId, `${k.replace(/\W+/g, '-')}-${n}`); o[n] = {menu: r.menu, feeLine: r.feeLine, met: r.met, buttons: r.buttons, noButton: r.noButton, errorWindow: r.errorWindow, text: r.feeLine || r.met ? undefined : r.text}; }
                    o.decision = await se.decision(J.t, S.submissionId, 'Accept and Skip Review', `${k.replace(/\W+/g, '-')}-decision`);
                    return o;
                });
                await read('in force');
                await step('a workflow left open', async () => {
                    const a = (await se.workflow(J.t, S.submissionId, 'stale-before')).menu;
                    fact('emptied', await mg.saveTypes(J.t, {[APC]: ''}, 'emptied'));
                    await sleep(1500); const b = await se.page.locator('.pkpWorkflow__submissionPayments > button').count(); await se.snap('stale-after');
                    await se.page.reload(); await idle(se.page); await sleep(1500); return {before: a, unreloaded: b, reloaded: await se.page.locator('.pkpWorkflow__submissionPayments > button').count()};
                });
                await read('emptied');
                await mg.saveTypes(J.t, {[APC]: '0.5'}, 'half', {reload: false}); await read('0.5');
                await mg.saveTypes(J.t, {[APC]: '0'}, 'zero', {reload: false}); await read('0');
                await mg.saveTypes(J.t, {[APC]: '50'}, 'back', {reload: false}); await read('50 again');
                fact('unticked', await mg.settings(J.t, 'unticked', (t) => t.enableBox().uncheck())); await read('Enable unticked');
                fact('no instructions', await mg.settings(J.t, 'no-instructions', async (t) => { await t.enableBox().check(); await t.instructionsBox().fill(''); })); await read('instructions emptied');
                fact('paypal', await mg.settings(J.t, 'paypal-empty', async (t) => { await t.pluginSelect().selectOption({label: 'Paypal Fee Payment'}); })); await read('PayPal, no account name');
                fact('paypal account', await mg.settings(J.t, 'paypal-account', async (t) => { await t.accountNameBox().fill('test'); })); await read('PayPal, account name');
            }

            // ================================================================ pages
            if (part === 'pages') {
                const desk = tag('u52cbdesk');
                const J = await journal('pages', pay({purchaseArticleFee: 5, purchaseIssueFee: 7, membershipFee: 20}), {publishingMode: 'subscription', subscriptionName: 'Subscriptions Desk', subscriptionEmail: `${desk}@mail.test`, subscriptionMailingAddress: '1 Desk Road',
                    subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}], issues: [{...issue, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]});
                const A = await submission(J, 'a', {published: true, issue, galleys: [{label: 'PDF', file: 'article.pdf'}, {label: 'HTML', file: 'article.html'}]});
                const D = await submission(J, 'd', {submitted: false, participants: undefined});
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                fact('fees', (await mg.saveTypes(J.t, {[APC]: '50'}, 'apc')).reloaded);
                const p = await someone();
                const PUBLIC = {home: '', about: '/about', submissions: '/about/submissions', subscriptions: '/about/subscriptions', contact: '/about/contact', masthead: '/about/editorialMasthead', privacy: '/about/privacy', issue: '/issue/current', archive: '/issue/archive',
                    article: `/article/view/${A.submissionId}`, search: '/search/search?query=Tidal', register: '/user/register', login: '/login'};
                const walk = async (who, pages) => step(`pages, ${who}`, async () => { const o = {}; for (const [k, a] of Object.entries(pages)) { const f = await p.land(at(J.t, a), `${who}-${k}`); o[k] = {h1: f.h1, galleys: f.galleys, hits: f.hits, chain: f.chain}; } return o; });
                await walk('visitor', PUBLIC);
                await p.as(J.u('rd'), J.t);
                await walk('reader', {...PUBLIC, mySubscriptions: '/user/subscriptions', dashboard: '/dashboard/mySubmissions'});
                await step('reader, Profile', async () => {
                    await p.land(at(J.t, '/user/profile'), 'reader-profile'); const o = {};
                    const tabs = p.page.locator('#profileTabs > ul a, ul.ui-tabs-nav a'); for (let i = 0; i < await tabs.count(); i++) { const n = flat(await tabs.nth(i).innerText()); await tabs.nth(i).click(); await idle(p.page); await sleep(500); o[n] = (await p.front()).hits; await p.snap(`reader-profile-${i}`); } return o;
                });
                await p.as(J.u('au'), J.t);
                await walk('author', {home: '', about: '/about', submissions: '/about/submissions', start: '/submission', dashboard: '/dashboard/mySubmissions'});
                await step('author, the wizard', async () => {
                    const {SubmissionWizardPage} = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPage.js'));
                    const w = new SubmissionWizardPage(p.page, J.t); const o = {};
                    const read = async (k) => { await idle(p.page).catch(() => {}); o[k] = (await p.front()).hits; await p.snap(`author-wizard-${k}`); };
                    await w.goto(D.submissionId); await read('Details');
                    await w.fillRichText('titleAbstract-abstract-control-en', 'An abstract on the tides.');
                    await w.continueTo('Upload Files'); await w.uploadFile(); await read('Upload-Files');
                    await w.continueTo('Contributors'); await read('Contributors');
                    await w.continueTo('For the Editors'); await read('For-the-Editors');
                    await w.continueToReview(D.submissionId); await read('Review');
                    await w.submitAndConfirm(); await read('complete'); return o;
                });
                const links = (k) => step(`links, ${k}`, async () => { const o = {}; for (const n of ['home', 'issue', 'article']) o[n] = (await p.land(at(J.t, PUBLIC[n]), `links-${k.replace(/\W+/g, '-')}-${n}`)).galleys; return o; });
                await p.as(J.u('rd'), J.t);
                await links('article 5, issue 7');
                await step('reader presses "Full Issue"', async () => { await p.land(at(J.t, '/issue/current'), 'full-issue-before'); const f = await p.press(p.page.locator('.galleys a.obj_galley_link, section.galleys a').first(), 'full-issue-pressed'); return {h1: f.h1, rows: f.rows, chain: f.chain, absent: f.absent}; });
                await mg.saveTypes(J.t, {[ARTICLE]: '5.5', [ISSUE]: '1234.25'}, 'decimals', {reload: false}); await links('article 5.5, issue 1234.25');
                await mg.saveTypes(J.t, {[ARTICLE]: '', [ISSUE]: '7'}, 'issue-only', {reload: false}); await links('no article, issue 7');
                await mg.saveTypes(J.t, {[ARTICLE]: '', [ISSUE]: ''}, 'none', {reload: false}); await links('neither');
                await mg.saveTypes(J.t, {[ARTICLE]: '5', [ISSUE]: '7', only: true}, 'only-pdf', {reload: false}); await links('only PDF restricted');
            }

            // ================================================================ list
            if (part === 'list') {
                const J = await journal('list', pay({publicationFee: 12.5}), {itemsPerPage: 2});
                const O = await journal('other', pay({publicationFee: 50}));
                const s = []; for (const k of ['a', 'b', 'c', 'd', 'e']) s.push((await submission(J, k)).submissionId);
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                const se = await someone(); await se.as(J.u('se'), J.t);
                await step('empty', () => mg.list(J.t, 'empty'));
                await se.fee(J.t, s[0], 'Paid', 'a-paid'); await sleep(1200);
                await step('one', () => mg.list(J.t, 'one'));
                await se.fee(J.t, s[1], 'Waived', 'b-waived'); await sleep(1200);
                await step('two', () => mg.list(J.t, 'two'));
                await mg.saveTypes(J.t, {[APC]: '1234.56'}, 'fee-1234', {reload: false});
                await mg.fee(J.t, s[2], 'Paid', 'c-paid'); await sleep(1200);
                await mg.fee(J.t, s[3], 'Waived', 'd-waived'); await sleep(1200);
                await mg.saveTypes(J.t, {[APC]: '999999.99'}, 'fee-below-million', {reload: false});
                await mg.fee(J.t, s[4], 'Paid', 'e-paid');
                const pager = async (P, label) => {
                    const o = {first: await P.list(J.t, `${label}-page-1`)};
                    for (const n of ['2', '3']) { const l = P.page.locator('#subscriptionsTabs .gridPaging:visible a').filter({hasText: new RegExp(`^${n}$`)}).first(); if (!(await l.count())) { o[n] = 'no link'; continue; } await l.click(); await idle(P.page); await sleep(900); o[n] = await P.readList(); await P.snap(`${label}-page-${n}`); }
                    return o;
                };
                await step('five, Journal Manager', () => pager(mg, 'mg'));
                for (const n of [10, 25]) await step(`five, "Items per page" ${n}`, () => mg.perPage(J.t, n, `mg-per-page-${n}`));
                await step('a row pressed', async () => {
                    await mg.list(J.t, 'press-before'); const reqs = []; const on = (r) => reqs.push(`${r.method()} ${rel(r.url())}`); mg.page.on('request', on); const u = mg.page.url();
                    const row = mg.page.locator('#subscriptionsTabs .pkp_controllers_grid:visible tr.gridRow').first(); for (let i = 0; i < 4; i++) await row.locator('td').nth(i).click(); await sleep(1500);
                    mg.page.off('request', on); await mg.snap('press-after'); return {reqs, moved: mg.page.url() !== u, dialogs: await mg.page.locator('[role=dialog]:visible').count()};
                });
                // the stored amount has eight digits: an APC of 1000000 or more, "Paid" on a submission never recorded and on one waived
                await step('1000000', async () => {
                    const o = {save: (await mg.saveTypes(J.t, {[APC]: '1000000'}, 'fee-million')).reloaded.publicationFee};
                    for (const [k, id] of [['waived', s[3]], ['fresh', (await submission(J, 'f')).submissionId]]) {
                        await mg.workflow(J.t, id, `million-${k}-workflow`); const m = new WorkflowPaymentsMenu(mg.page); await m.open();
                        const chosen = () => m.choice().locator('input:checked').evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim(), null, {timeout: 4000}).catch(() => null);
                        const before = await chosen(); await m.radio('Paid').check();
                        const w = mg.page.waitForResponse((r) => /\/payment(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).then((r) => r.status()).catch(() => null);
                        await m.saveButton().click(); const status = await w; await sleep(1500); await idle(mg.page);
                        const seen = await mg.snap(`million-${k}-paid`);
                        const dialog = flat(await mg.page.locator('[role=dialog]:visible').last().innerText().catch(() => null), 300);
                        await mg.workflow(J.t, id, `million-${k}-after`); const n = new WorkflowPaymentsMenu(mg.page); await n.open(); const after = await n.choice().locator('input:checked').evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim(), null, {timeout: 4000}).catch(() => null);
                        o[k] = {before, status, notices: seen.notices, dialog, after};
                    }
                    o.list = await mg.list(J.t, 'million-list'); return o;
                });
                await mg.as(J.u('sm'), J.t); await step('five, Subscription Manager', () => pager(mg, 'sm'));
                await mg.as(O.u('mg'), O.t); await step("another journal's list", () => mg.list(O.t, 'other'));
            }

            // ================================================================ many
            if (part === 'many') {
                const J = await journal('many', pay({publicationFee: 50}));
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                const s = []; for (let i = 1; i <= 26; i++) s.push((await submission(J, `n${i}`)).submissionId);
                await step('the first, "Paid"', () => mg.fee(J.t, s[0], 'Paid', 'first')); await sleep(1100);
                for (let i = 1; i < 26; i++) {
                    await mg.page.goto(at(J.t, `/dashboard/editorial?workflowSubmissionId=${s[i]}`)); await idle(mg.page); await new WorkflowPaymentsMenu(mg.page).saveOption('Waived');
                    if (i === 24) await step('25 records', async () => { const l = await mg.list(J.t, 'twenty-five'); return {rows: l.rows.length, last: l.rows[l.rows.length - 1], paging: l.paging, links: l.links}; });
                }
                await step('26 records', async () => { const l = await mg.list(J.t, 'twenty-six'); return {rows: l.rows.length, last: l.rows[l.rows.length - 1], paid: l.rows.filter((r) => /50 USD/.test(r[2])).length, paging: l.paging, links: l.links}; });
                for (const n of [50, 10, 100]) await step(`26 records, "Items per page" ${n}`, () => mg.perPage(J.t, n, `per-page-${n}`));
                await step('the first record in its own menu', async () => { await mg.workflow(J.t, s[0], 'first-workflow'); const m = new WorkflowPaymentsMenu(mg.page); await m.open(); await mg.snap('first-menu'); return m.choice().locator('input:checked').evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim()); });
            }

            // ================================================================ online
            if (part === 'online') {
                const desk = tag('u52cbdesk');
                const J = await journal('online', pay({purchaseArticleFee: 5, purchaseIssueFee: 7, membershipFee: 20}), {publishingMode: 'subscription', subscriptionName: 'Subscriptions Desk', subscriptionEmail: `${desk}@mail.test`, subscriptionMailingAddress: '1 Desk Road',
                    subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}], issues: [{...issue, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]},
                [['ra', 'reader', 'Ria', 'Article'], ['ri', 'reader', 'Ivo', 'Issue'], ['ry', 'reader', 'Rae', 'Yearly'], ['rm', 'reader', 'Mo', 'Member']]);
                const A = await submission(J, 'a', {published: true, issue, galleys: [{label: 'PDF', file: 'article.pdf'}]});
                const Q = await submission(J, 'q');
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                await mg.saveTypes(J.t, {[APC]: '50'}, 'apc', {reload: false});
                const p = await someone();
                const buy = (k, user, open) => step(k, async () => { await p.as(J.u(user), J.t); const f = await open(); const r = f.notify ? fulfil(f.notify) : null; await sleep(1200); return {h1: f.h1, rows: f.rows, id: f.notify, fulfil: r}; });
                await buy('article', 'ra', async () => { await p.land(at(J.t, `/article/view/${A.submissionId}`), 'article-before'); return p.press(p.page.locator('a.obj_galley_link').first(), 'article-page'); });
                await buy('issue', 'ri', async () => { await p.land(at(J.t, '/issue/current'), 'issue-before'); return p.press(p.page.locator('.galleys a.obj_galley_link, section.galleys a').first(), 'issue-page'); });
                await buy('subscription', 'ry', async () => {
                    await p.land(at(J.t, '/user/purchaseSubscription/individual'), 'subscription-form'); const sel = p.page.locator('form#subscriptionForm select[name="typeId"]');
                    await sel.selectOption(await sel.locator('option').filter({hasText: 'Yearly'}).first().getAttribute('value'));
                    return p.press(p.page.locator('form#subscriptionForm button.submit, form#subscriptionForm button[type=submit]').first(), 'subscription-page');
                });
                await buy('membership', 'rm', () => p.land(at(J.t, '/user/payMembership'), 'membership-page'));
                await step('the APC', async () => {
                    const se = await someone(); await se.as(J.u('se'), J.t);
                    const d = await se.decision(J.t, Q.submissionId, 'Accept and Skip Review', 'apc-request', {recordIt: true});
                    const m = await app.mail.find({to: `${J.u('au')}@mail.test`, subject: 'Payment Request Notification', timeoutMs: 25_000});
                    const full = await app.mail.fullMessage(m.ID); const id = (`${full.HTML} ${full.Text}`.match(/payment\/pay\/(\d+)/) || [])[1];
                    const r = id ? fulfil(id) : null; const wf = await se.workflow(J.t, Q.submissionId, 'apc-after'); const menu = new WorkflowPaymentsMenu(se.page); await menu.open(); await se.snap('apc-after-menu');
                    return {d, id, fulfil: r, wf, chosen: await menu.choice().locator('input:checked').evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim()).catch(() => null)};
                });
                await step('list, Journal Manager', () => mg.list(J.t, 'list'));
                await step('the bought article opens', async () => { await p.as(J.u('ra'), J.t); const f = await p.land(at(J.t, `/article/view/${A.submissionId}`), 'article-after'); const g = await p.press(p.page.locator('a.obj_galley_link').first(), 'article-after-pressed'); return {galleys: f.galleys, after: [g.h1, g.chain]}; });
                await mg.saveTypes(J.t, {[ARTICLE]: '1000000'}, 'article-million', {reload: false});
                await buy('article at 1000000', 'rm', async () => { await p.land(at(J.t, `/article/view/${A.submissionId}`), 'million-before'); return p.press(p.page.locator('a.obj_galley_link').first(), 'million-page'); });
                await step('buyer merged by the Journal Manager', () => mg.merge(J.t, J.u('ra'), J.u('rd'), 'merged'));
                await step('list after', () => mg.list(J.t, 'list-after-merge'));
            }

            // ================================================================ merge
            if (part === 'merge') {
                const subs = {publishingMode: 'subscription', subscriptionName: 'Subscriptions Desk', subscriptionEmail: `${tag('u52cbdesk')}@mail.test`, subscriptionMailingAddress: '1 Desk Road', subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}]};
                const J = await journal('merge', pay({publicationFee: 50}), (t) => ({...subs, subscriptions: [{user: `${t}a2`, type: 'Yearly', dateStart: '2026-12-01', dateEnd: '2027-12-01'}], issues: [{...issue, published: false}]}), [['a2', 'author', 'Ursula', 'Payer']]);
                const X = await submission(J, 'paid', PROD, 'a2');
                const Y = await submission(J, 'waived', PROD);
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                const page = mg.page;
                const subscribers = async (label) => { await page.goto(at(J.t, '/payments')); await idle(page); await sleep(600); const r = await mg.readList(); await mg.snap(label, {list: r}); return r && r.rows; };
                await mg.fee(J.t, X.submissionId, 'Paid', 'x-paid'); await sleep(1200);
                const se = await someone(); await se.as(J.u('se'), J.t); await se.fee(J.t, Y.submissionId, 'Waived', 'y-waived');
                fact('before', {list: await mg.list(J.t, 'before'), subscriptions: await subscribers('before-subscriptions'), publish: await mg.publish(J.t, X.submissionId, 'before-publish')});
                await step('merged', () => mg.merge(J.t, J.u('a2'), J.u('rd'), 'merged'));
                const after = async (k, id, other) => {
                    await step(`${k}: list`, () => mg.list(J.t, `${k}-list`));
                    await step(`${k}: list, waited 20 s`, async () => { await sleep(20_000); await mg.snap(`${k}-list-waited`); return flat(await page.locator('#subscriptionsTabs [role=tabpanel]:visible').first().innerText().catch(() => null), 200); });
                    await step(`${k}: subscriptions`, () => subscribers(`${k}-subscriptions`));
                    await step(`${k}: menu`, async () => { const wf = await mg.workflow(J.t, id, `${k}-workflow`); const b = page.locator('.pkpWorkflow__submissionPayments > button').first(); await b.click({timeout: 8000}); await sleep(2500); await mg.snap(`${k}-menu`); return {wf, menu: flat(await page.locator('.pkpWorkflow__submissionPayments .pkpDropdown__content').innerText().catch(() => null), 200)}; });
                    await step(`${k}: publish`, () => mg.publish(J.t, id, `${k}-publish`));
                    await step(`${k}: the other submission's menu`, async () => { const wf = await mg.workflow(J.t, other, `${k}-other`); const m = new WorkflowPaymentsMenu(page); await m.open(); await mg.snap(`${k}-other-menu`); return {wf, chosen: await m.choice().locator('input:checked').evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim()).catch(() => null)}; });
                };
                await after('merged', X.submissionId, Y.submissionId);
                // the saver of a waiver merged, on a journal with no other record
                const K = await journal('waiver', pay({publicationFee: 50}), {issues: [{...issue, published: false}]}, [['s2', 'sectionEditor', 'Wanda', 'Waiver']]);
                const Z = await submission(K, 'z', {...PROD, participants: [{username: K.u('s2'), role: 'sectionEditor'}]});
                const s2 = await someone(); await s2.as(K.u('s2'), K.t); await s2.fee(K.t, Z.submissionId, 'Waived', 'waiver-saved');
                await mg.as(K.u('mg'), K.t);
                fact('waiver: before', await mg.list(K.t, 'waiver-before'));
                await step('waiver: merged', () => mg.merge(K.t, K.u('s2'), K.u('se'), 'waiver-merged'));
                await step('waiver: list', () => mg.list(K.t, 'waiver-list'));
                await step('waiver: publish', () => mg.publish(K.t, Z.submissionId, 'waiver-publish'));
            }

            // ================================================================ signout
            if (part === 'signout') {
                const J = await journal('signout', pay({membershipFee: 20}));
                const N = await journal('fresh', null);
                const p = await someone();
                const ADDR = {membership: '/user/payMembership', individual: '/user/purchaseSubscription/individual', institutional: '/user/purchaseSubscription/institutional'};
                const visit = async (ctx, a, label) => { const f = await p.land(at(ctx, a), label); return {chain: f.chain, title: f.title, h1: f.h1, bodyLength: f.bodyLength, rows: f.rows, text: flat(f.text, 200)}; };
                for (const [k, a] of Object.entries(ADDR)) await step(`visitor, set up, ${k}`, () => visit(J.t, a, `visitor-${k}`));
                const R = await journal('required', pay({membershipFee: 20}), {publishingMode: 'subscription', subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}]});
                for (const [k, a] of Object.entries(ADDR)) await step(`visitor, set up, subscriptions required, ${k}`, () => visit(R.t, a, `visitor-required-${k}`));
                await step('visitor, fresh, membership', () => visit(N.t, ADDR.membership, 'visitor-fresh'));
                await p.as(N.u('rd'), N.t); await step('Reader, fresh, membership', () => visit(N.t, ADDR.membership, 'reader-fresh'));
                await p.as(J.u('rd'), J.t); await step('Reader, set up, membership', () => visit(J.t, ADDR.membership, 'reader-set-up'));
                const mg = await someone(); await mg.as(J.u('mg'), J.t);
                await mg.settings(J.t, 'unticked', (t) => t.enableBox().uncheck()); await step('Reader, unticked, membership', () => visit(J.t, ADDR.membership, 'reader-unticked'));
                await mg.settings(J.t, 'emptied', async (t) => { await t.enableBox().check(); await t.instructionsBox().fill(''); }); await step('Reader, no instructions, membership', () => visit(J.t, ADDR.membership, 'reader-emptied'));
            }

            // ================================================================ asserts
            if (part === 'asserts') {
                const J = await journal('asserts', pay({membershipFee: 20}));
                const visit = async (p, on, label) => { const f = await p.land(on.url(`/index.php/${J.t}/user/payMembership`), label); return {chain: f.chain, h1: f.h1, rows: f.rows, bodyLength: f.bodyLength}; };
                const p = await someone(); await p.as(J.u('rd'), J.t);
                await step('assertions off (the fleet)', () => visit(p, app, 'off'));
                const dir = `${outFile('ini')}-dir`; fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'assert.ini'), 'zend.assertions = 1\n');
                process.env.PHP_INI_SCAN_DIR = `:${dir}`;
                let own;
                try { own = await ownServer(app); } finally { delete process.env.PHP_INI_SCAN_DIR; }
                try {
                    const o = await someone(own.app); await o.as(J.u('rd'), J.t);
                    await step('assertions on', () => visit(o, own.app, 'on'));
                    fact('log', fs.readFileSync(own.logFile, 'utf8').split('\n').filter((l) => /assert|Fatal|payment type/i.test(l)).slice(-6).map((l) => flat(l, 300)));
                    await o.close().catch(() => {}); people.pop();
                } finally { await own.close(); }
            }

            // ================================================================ omp
            if (part === 'omp') {
                const t = tag('u52cbomp');
                await app.api.createContext({tag: t, context: {name: `U52 omp ${t}`, contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}, payments: pay(),
                    users: [U(t, 'mg', 'manager', 'Kim', 'Manager'), U(t, 'au', 'author', 'Ada', 'Author'), U(t, 'rd', 'reader', 'Rae', 'Reader'), U(t, 'r2', 'reader', 'Rob', 'Remains')]});
                note(`K2 [omp] omp: scratch press ${t}`);
                const B = await app.api.createSubmission({tag: `${t}b`, context: t, submitter: `${t}au`, title: `Tidal book ${t}`, published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript', price: '25'}]});
                const p = await someone(); const mg = await someone(); await mg.as(`${t}mg`, t);
                const book = at(t, `/catalog/book/${B.submissionId}`);
                const file = () => p.page.locator('a.cmp_download_link, a').filter({hasText: /PDF/}).first();
                const open = async (user, k) => { await p.as(`${t}${user}`, t); const b = await p.land(book, `${k}-book`); const f = await p.press(file(), `${k}-file`); return {link: b.text.match(/\S* ?Purchase[^)]*\)/) || null, h1: f.h1, rows: f.rows, title: f.title, notify: f.notify, chain: f.chain, text: flat(f.text, 200)}; };
                const first = await step('the reader presses the file', () => open('rd', 'first'));
                await step('completed from PHP', () => (first && first.notify ? fulfil(first.notify) : 'no payment id'));
                await step('the reader presses it again', () => open('rd', 'bought'));
                await step('the other reader, before', () => open('r2', 'other'));
                await step('merged', () => mg.merge(t, `${t}rd`, `${t}r2`, 'merged'));
                await step('the remaining account', () => open('r2', 'remaining'));
                await step('the book for the manager', async () => { const w = await mg.workflow(t, B.submissionId, 'after-workflow'); return w; });
                await step('/payments on a press', async () => { const f = await mg.land(at(t, '/payments'), 'payments-address'); return {text: f.text, chain: f.chain}; });
            }
        } catch (e) {
            fact('PART FAILED', flat(e.stack || e.message, 1200));
        } finally {
            for (const p of people) { record(`k2-${part}-dialogs`, {[p.who]: p.dialogs}, {merge: true}); await p.close().catch(() => {}); }
        }
    }
});
