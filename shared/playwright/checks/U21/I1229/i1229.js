// U21 incidentals of 2026-12-29, claim check chunk IK4: the submission wizard on OJS, OMP and OPS `main`, on scratch contexts.
// Spec docs/specs/U21-submission-wizard.md: Rule 14a and A34 (part `submit`), Rules 9a, 9b, 9c and A19 (part `gateway`).
// No assertions: the script records, the reader judges.
//   submit   a Journal (Press, Preprint Server) Manager finishes an Author's draft from "Active submissions" and presses "Submit":
//            the Author's account disabled and a comment typed; disabled and the box empty; enabled and a comment typed (control)
//   agree    the disabled Author's draft again, a comment typed, on a context with a copyright notice, its box ticked by the Manager;
//            and the same with the Author enabled (control): the activity log's line for the agreement
//   gateway  the Author's first save of "Details" (an abstract, "Continue") answered once by a route the server never sees, as a
//            lost connection or a proxy does: no answer, 500, 403, 502, 503, 504; what the footer, the buttons, the traffic and
//            a reload show. The later saves of the visit reach the server.
// Helpers: ../../issues/submit-fails-disabled-editor-on-draft/lib.js, ../../issues/wizard-refused-save-hangs-saving/lib.js.
// Run each app twice (PROBE_RUN=r1, r2); PART=submit,agree,gateway (default all):
//   PROBE_RUN=r1 PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs shared/playwright/checks/U21/I1229/i1229.js
// Facts: u21-facts-<run>-<app>.json; screens u21-<label>-<run>-<app>.json / .png.
const {forEachApp, launch, signIn, screen, shot, record, note, idle, tag, sql, serverLog} = require('../../../probe');
const A = require('../../issues/submit-fails-disabled-editor-on-draft/lib.js');
const W = require('../../issues/wizard-refused-save-hangs-saving/lib.js');

const PARTS = (process.env.PART || 'submit,agree,gateway').split(',');
const RUN = process.env.PROBE_RUN || 'r0';
const CASES = [['none', 0], ['500', 500], ['403', 403], ['502', 502], ['503', 503], ['504', 504]];
const ABS = 'titleAbstract-abstract-control-en';

forEachApp(async (app) => {
    const facts = {};
    const fact = (k, v) => { facts[k] = v; record('u21-facts', {[k]: v}, {merge: true}); console.log(`[u21 ${RUN} ${app.name}] ${k}`, JSON.stringify(v).slice(0, 260)); };
    const t = tag(`ik4w${RUN}`);
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const file = isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]};
    const section = isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]};
    const users = [{username: `${t}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}];
    for (const k of ['d', 'q', 'e', 'g']) users.push({username: `${t}${k}`, roles: ['author'], givenName: `Ada${k}`, familyName: `Author${k}`});
    const made = await app.api.createContext({tag: t, context: {name: `IK4 W ${t}`, acronym: 'IKW', country: 'CA'}, ...section, users});
    const bag = Object.create(app, {contextPath: {value: t, enumerable: true}});
    const draft = (k, who, extra = {}) => app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}${who}`, title: `Draft ${k} ${t}`, submitted: false, ...file, ...extra});
    fact('seed', {t, contextId: made.contextId});
    note(`[${app.name}] ${RUN}: U21 scratch context ${t}`);

    // the copyright notice is the context's own, so `agree` makes a second one
    const c2 = `${t}c`;
    if (PARTS.includes('agree')) await app.api.createContext({tag: c2, context: {name: `IK4 C ${t}`, acronym: 'IKC', country: 'CA'}, ...section, copyrightNotice: 'Authors keep their copyright.',
        users: [{username: `${c2}mg`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, ...['x', 'y'].map((k) => ({username: `${c2}${k}`, roles: ['author'], givenName: `Ada${k}`, familyName: `Author${k}`}))]});
    for (const part of ['submit', 'agree'].filter((p) => PARTS.includes(p))) {
        const agree = part === 'agree'; const {page, close} = await launch(app);
        // the shadowed names below are this part's context
        await (async (t, bag, draft) => {
        try {
            await signIn(page, `${t}mg`, {contextPath: t});
            for (const [k, disabled, comment] of agree ? [['x', true, `Note x ${t}`], ['y', false, `Note y ${t}`]] : [['d', true, `Note d ${t}`], ['q', true, ''], ['e', false, `Note e ${t}`]]) {
                const o = {disabled, comment};
                try {
                    const s = await draft(k, k, {abstract: 'An abstract.'}); o.id = s.submissionId;
                    if (disabled) o.disable = await A.disableUser(page, bag, `Ada${k} Author${k}`);
                    const title = `Draft ${k} ${t}`;
                    o.row = await A.resumeDraft(page, bag, title, 'editorial?currentViewId=active');
                    // the file is seeded: on "Upload Files" go on
                    o.steps = [];
                    for (let i = 0; i < 9; i++) {
                        const step = await A.currentStep(page); o.steps.push(step); if (/Review$/.test(step)) break;
                        const c = page.locator('#commentsForTheEditors-commentsForTheEditors-control_ifr');
                        if (comment && (await c.isVisible().catch(() => false))) { await W.typeRich(page, 'commentsForTheEditors-commentsForTheEditors-control', comment); o.commentOn = step; }
                        if (await page.locator(`#${ABS}_ifr`).isVisible().catch(() => false)) await W.typeRich(page, ABS, 'An abstract.');
                        const rel = page.getByRole('radio', {name: 'This preprint has not been published elsewhere.'});
                        if (isOPS && (await rel.isVisible().catch(() => false))) await rel.check();
                        await W.pressContinue(page); await A.sleep(900); await idle(page).catch(() => {});
                    }
                    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: 30_000}).catch(() => {}); await idle(page).catch(() => {});
                    record(`u21-${k}-review`, await screen(page)); o.problemsBefore = await A.problems(page);
                    if (agree) { const b = page.getByRole('checkbox', {name: /I agree to the copyright statement/}); await b.check(); o.agreed = await b.isChecked(); await A.sleep(600); }
                    const since = new Date(Date.now() - 1000); const log = serverLog(app), from = log.mark();
                    o.submit = await A.submit(page);
                    record(`u21-${k}-submitted`, await screen(page)); await shot(page, `u21-${k}-submitted`).catch(() => {});
                    o.log = log.since(from, {only: `/${t}/`}).map((x) => A.flat(x, 400)).slice(0, 5);
                    if (!o.submit.complete) { // "Back", then "Continue"; then the wizard's address again
                        const b = W.footer(page).getByRole('button', {name: 'Back', exact: true}); await b.click().catch(() => {}); await A.sleep(1200); await W.pressContinue(page).catch(() => {}); await A.sleep(1500); await idle(page).catch(() => {});
                        o.backAndContinue = {step: await A.currentStep(page), problems: await A.problems(page), controls: await W.readControls(page)};
                    }
                    await page.goto(app.url(`/index.php/${t}/en/submission?id=${o.id}`)); await idle(page).catch(() => {}); await A.sleep(800);
                    o.again = (await page.locator('h1').allInnerTexts()).map((x) => A.flat(x, 100)); record(`u21-${k}-again`, await screen(page));
                    o.stored = sql(app, `SELECT submission_progress, date_submitted IS NOT NULL, stage_id FROM submissions WHERE submission_id = ${Number(o.id)}`).trim();
                    await A.openWorkflow(page, bag, o.id); o.discussions = await A.discussions(page); o.participants = await A.participants(page); record(`u21-${k}-workflow`, await screen(page));
                    o.activity = await A.activityLog(page).catch((e) => A.flat(e.message, 200));
                    o.lists = {}; for (const v of ['needs-editor', 'active']) { await page.goto(app.url(`/index.php/${bag.contextPath || (agree ? c2 : t)}/en/dashboard/editorial?currentViewId=${v}`)); await idle(page).catch(() => {}); await A.sleep(1200); o.lists[v] = await page.getByRole('row').filter({hasText: `Author${k}`}).count(); record(`u21-${k}-list-${v}`, await screen(page)); }
                    await A.sleep(1500); o.mail = {}; for (const u of [`${t}${k}`, `${t}mg`]) { const r = await app.mail._search({to: `${u}@mail.test`}); o.mail[u] = (r.messages || []).filter((m) => new Date(m.Created) >= since).map((m) => m.Subject); }
                } catch (e) { o.error = A.flat(e.stack, 600); await shot(page, `u21-err-${k}`).catch(() => {}); }
                fact(`${part}-${k}`, o);
            }
        } finally { await close(); }
        })(...(agree ? [c2, Object.create(app, {contextPath: {value: c2, enumerable: true}}), (k, who, extra = {}) => app.api.createSubmission({tag: `${c2}${k}`, context: c2, submitter: `${c2}${who}`, title: `Draft ${k} ${c2}`, submitted: false, ...file, ...extra})] : [t, bag, draft]));
    }

    if (PARTS.includes('gateway')) {
        const {page, close} = await launch(app); await page.addInitScript(W.watchFooter);
        const traffic = [], errs = [];
        page.on('pageerror', (e) => errs.push({at: Date.now(), m: A.flat(e.message, 160)}));
        page.on('console', (m) => { if (m.type() === 'error') errs.push({at: Date.now(), m: A.flat(m.text(), 160)}); });
        const seen = (r, status) => { const u = new URL(r.url()); if (/\/publications\/\d+$/.test(u.pathname) && r.method() !== 'GET') traffic.push({at: Date.now(), status}); };
        page.on('response', (r) => seen(r.request(), r.status())); page.on('requestfailed', (r) => seen(r, 'no answer'));
        page.on('dialog', async (d) => { await d.accept().catch(() => {}); });
        try {
            await signIn(page, `${t}g`, {contextPath: t});
            for (const [k, status] of CASES) {
                const o = {status};
                try {
                    const s = await draft(`g${k}`, 'g'); const url = app.url(`/index.php/${t}/en/submission?id=${s.submissionId}`);
                    const toDetails = async () => { await page.locator('.pkpSteps__step__label--current').waitFor({timeout: 45_000}); await idle(page).catch(() => {}); for (let i = 0; i < 6 && !(await page.locator(`#${ABS}_ifr`).isVisible().catch(() => false)); i++) { await W.pressContinue(page); await A.sleep(500); } };
                    await page.goto(url); await toDetails(); o.step = await W.currentStep(page);
                    const answers = [status]; const re = /\/publications\/\d+$/;
                    const handler = async (route) => { if (route.request().method() === 'GET' || !answers.length) return route.continue(); const st = answers.shift(); if (!st) return route.abort('connectionfailed'); return route.fulfill({status: st, contentType: 'text/html', body: `<h1>${st}</h1>`}); };
                    await page.route((u) => re.test(u.pathname), handler);
                    const words = `Abstract ${k} ${t}`; await W.typeRich(page, ABS, words);
                    const t0 = Date.now(); const secs = (x) => Math.round((x - t0) / 100) / 10;
                    await W.pressContinue(page); o.dialogs = await W.watchDialogs(page, 15_000);
                    o.writes = traffic.filter((x) => x.at >= t0).map((x) => `${secs(x.at)} s: ${x.status}`);
                    o.footer = (await page.evaluate(() => window.__footer)).filter((x) => x.at >= t0).map((x) => `${secs(x.at)} s: ${x.text}`).slice(0, 14);
                    o.errors = errs.filter((x) => x.at >= t0).map((x) => `${secs(x.at)} s: ${x.m}`).slice(0, 6);
                    o.after = {step: await W.currentStep(page), ...(await W.readControls(page))}; record(`u21-g${k}`, await screen(page)); await shot(page, `u21-g${k}`).catch(() => {});
                    await W.pressOk(page); await A.sleep(700); o.afterOk = await W.readControls(page); await page.unroute((u) => re.test(u.pathname)).catch(() => {}); await page.unrouteAll({behavior: 'ignoreErrors'}).catch(() => {});
                    await page.goto('about:blank'); await page.goto(url); await page.locator('.pkpSteps__step__label--current').waitFor({timeout: 45_000}); await idle(page).catch(() => {});
                    const ask = page.getByRole('dialog').filter({hasText: 'Unsaved Changes'}); o.unsavedAsked = await ask.waitFor({timeout: 3000}).then(() => true).catch(() => false);
                    if (o.unsavedAsked) { await ask.getByRole('button', {name: 'Yes', exact: true}).click(); await A.sleep(2500); await idle(page).catch(() => {}); }
                    o.stored = A.flat(sql(app, `SELECT setting_value FROM publication_settings WHERE publication_id = ${Number(s.publicationId)} AND setting_name = 'abstract' AND locale = 'en'`), 200);
                    await toDetails(); await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, ABS, {timeout: 20_000}).catch(() => {});
                    o.boxAfterReload = await page.evaluate((i) => window.tinymce.get(i).getContent(), ABS).catch(() => null); record(`u21-g${k}-reloaded`, await screen(page));
                } catch (e) { o.error = A.flat(e.stack, 600); await shot(page, `u21-err-g${k}`).catch(() => {}); await page.unrouteAll({behavior: 'ignoreErrors'}).catch(() => {}); }
                fact(`gateway-${k}`, o);
            }
        } finally { await close(); }
    }
});
