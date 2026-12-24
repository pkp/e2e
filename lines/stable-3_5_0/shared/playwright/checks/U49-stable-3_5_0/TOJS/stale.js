// U49 on stable-3_5_0 (Rules 14a, 14b): what the open "Issue" page shows and saves after the article is published, scheduled or taken back (OJS).
// Run (OJS, s1 then s2; seeds its own scratch journal; reads one scratch row by SQL as evidence):
//   PKP_E2E_LINE=stable-3_5_0 bin/app-lock.sh shared ojs -- env PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U49-stable-3_5_0 PROBE_AGENT=tojs PROBE_RUN=s1 node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/TOJS/stale.js
const {forEachApp, launch, signIn, record, tag, sql} = require('../../../probe');
const flat = (s) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim());
forEachApp(async (app) => {
    const t = tag('u49tojs');
    const BACK = 'Vol. 1 No. 1 (2020)'; const NEXT = 'Vol. 2 No. 1 (2030)';
    await app.api.createContext({tag: t, issues: [{volume: 1, number: 1, year: 2020, published: true}, {volume: 2, number: 1, year: 2030}],
        users: [{username: `${t}mg`, roles: ['manager']}, {username: `${t}au`, roles: ['author']}]});
    const mk = (k) => app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}au`, title: `Stale ${t}${k}`, decisions: ['skipExternalReview', 'sendToProduction']});
    const subs = {sched: await mk('a'), publ: await mk('b'), edit: await mk('c')};
    const {browser, page} = await launch(app);
    await signIn(page, `${t}mg`);
    const failed = []; page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`); });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
    const prim = () => page.locator('[data-cy="workflow-primary-items"]');
    const read = async () => { await page.waitForTimeout(3000); return {
        left: flat(await page.locator('[data-cy="workflow-controls-left"]').innerText()), right: flat(await page.locator('[data-cy="workflow-controls-right"]').innerText()),
        sentence: flat(await prim().locator('.pkpFormField--selectIssue').innerText()), date: await prim().locator('input[name="datePublished"]').inputValue(),
        save: await prim().getByRole('button', {name: 'Save', exact: true}).isEnabled(), warning: await page.getByText('This version has been published').count()}; };
    const go = async (s) => { await page.goto(`${app.baseURL}/index.php/${t}/dashboard/editorial?workflowSubmissionId=${s.submissionId}`); await page.locator('nav').getByRole('link', {name: 'Issue', exact: true}).click(); await prim().locator('.pkpFormField--selectIssue').waitFor(); };
    const leaveAndBack = async () => { await page.locator('nav').getByRole('link', {name: 'Title & Abstract', exact: true}).click(); await page.waitForTimeout(1500); await page.locator('nav').getByRole('link', {name: 'Issue', exact: true}).click(); return read(); };
    const right = (n) => page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: n, exact: true}).click();
    const db = (s) => sql(app, `select status, date_published from publications where publication_id=${s.publicationId}`);
    const out = {tag: t};
    for (const [k, issue, confirm, back] of [['sched', NEXT, 'Schedule For Publication', 'Unschedule'], ['publ', BACK, 'Publish', 'Unpublish']]) {
        const s = subs[k]; const o = out[k] = {};
        try {
            await go(s); o.first = await read(); await right('Schedule For Publication');
            await page.locator('select[name="issueId"]').selectOption({label: issue}); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click();
            await page.locator('.pkpWorkflow__publishModal').getByRole('button', {name: confirm, exact: true}).click();
            await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: back, exact: true}).waitFor();
            o.standing = await read(); o.db = db(s); o.afterLeaving = await leaveAndBack();
            await right(back); await page.getByRole('dialog', {name: back, exact: true}).getByRole('button', {name: back, exact: true}).click();
            await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Schedule For Publication', exact: true}).waitFor();
            o.takenBack = await read(); o.takenBackLeft = await leaveAndBack(); o.db2 = db(s);
        } catch (e) { o.error = String(e.message).slice(0, 600); }
    }
    { // scheduled while standing on the page, then the page's own "Save" with "Pages" typed
        const s = subs.edit; const o = out.edit = {};
        try {
            await go(s); await right('Schedule For Publication');
            await page.locator('select[name="issueId"]').selectOption({label: NEXT}); await page.getByRole('dialog').last().getByRole('button', {name: 'Save', exact: true}).click();
            await page.locator('.pkpWorkflow__publishModal').getByRole('button', {name: 'Schedule For Publication', exact: true}).click();
            await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Unschedule', exact: true}).waitFor();
            o.standing = await read(); const dbi = () => sql(app, `select status, issue_id from publications where publication_id=${s.publicationId}`); o.db = dbi();
            await prim().locator('input[name="pages"]').fill('5-6'); await prim().getByRole('button', {name: 'Save', exact: true}).click(); o.saved = await read(); o.dbSaved = dbi(); o.savedLeft = await leaveAndBack();
        } catch (e) { o.error = String(e.message).slice(0, 600); }
    }
    out.failed = failed; out.errors = errors; record('tojs-stale', out); console.log(JSON.stringify(out, null, 1));
    await browser.close();
});
