/**
 * U24 on stable-3_5_0: the form of the publication page left stays on screen,
 * editable, under the new page's heading until the new page's form has loaded,
 * and what is typed in it is lost. Every form request is answered 3 s late.
 *
 * Run per app, twice (PROBE_RUN=s1, s2):
 *   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U24-stable-3_5_0 PROBE_AGENT=F1228 PROBE_RUN=s1 \
 *     bin/app-lock.sh shared <app> -- node bin/probe.js <app> <this file>
 */
const {forEachApp, launch, signIn, record, shot, tag, idle} = require('../../../probe');
const ENTRY = {ojs: 'Issue', omp: 'Catalog Entry', ops: 'Preprint entry'};
forEachApp(async (app) => {
    const t = tag('fl1228');
    const ctx = await app.api.createContext({tag: t, users: [
        {username: `${t}mg`, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
        {username: `${t}au`, givenName: 'Ada', familyName: 'Author', roles: ['author']},
    ]});
    const {submissionId} = await app.api.createSubmission({tag: t, context: ctx.path || t, submitter: `${t}au`, title: `Stale form ${t}`});
    const {page, close} = await launch(app);
    const out = {writes: [], steps: []};
    try {
        await signIn(page, `${t}mg`);
        await page.goto(app.url(`/index.php/${t}/en/dashboard/editorial?workflowSubmissionId=${submissionId}`));
        const nav = page.getByRole('dialog').getByRole('navigation');
        const main = page.locator('[data-cy="workflow-primary-items"]');
        const heading = page.locator('.pkp-modal-scroll-container h2').first();
        const box = main.locator('input[name="datePublished"]');
        const press = (label) => nav.getByRole('link', {name: label, exact: true}).click();
        const read = async (what) => out.steps.push({what, heading: (await heading.innerText()).replace(/\s+/g, ' '),
            boxes: await main.locator('.pkpFormFieldLabel').allInnerTexts(), date: (await box.count()) ? await box.inputValue() : null, editable: (await box.count()) ? await box.isEditable() : null});
        const entry = ENTRY[app.name];
        const save = async () => {
            const w = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/publications\/\d+$/.test(new URL(r.url()).pathname));
            await main.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await w;
            out.writes.push({status: r.status(), sent: new URLSearchParams(r.request().postData()).get('datePublished')});
            await main.getByRole('status').filter({hasText: 'Saved'}).waitFor();
        };
        await press(entry);
        await box.waitFor();
        await box.fill('2030-01-01');
        await save();
        await idle(page);
        await page.route(/_components\//, async (route) => {
            const response = await route.fetch();
            await new Promise((r) => setTimeout(r, 3000));
            await route.fulfill({response}).catch(() => {});
        });
        await press('Title & Abstract');
        await page.waitForTimeout(1000);
        await read(`1 s after pressing "Title & Abstract"`);
        await shot(page, 'left-form');
        await press(entry);
        await box.fill('2026-12-28');
        await read('typed after coming back');
        await page.waitForTimeout(4000);
        await read('4 s later');
        await save();
        await read('after "Save" and "Saved"');
    } finally {
        record('stale-form', out);
        console.log(app.name, JSON.stringify(out, null, 1));
        await close();
    }
});
