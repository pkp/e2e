// Part B, steps 1-2, on an install of 3.3 with the stable-3_3_0 dataset: the author starts a submission and leaves
// it on "3. Enter Metadata" (OPS: on "2. Upload Submission").
//   PKP_E2E_LINE=stable-3_3_0 PROBE_FEATURE=<3.3 fleet feature> PROBE_AGENT=<id> node bin/probe.js all <this file>
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, sql} = require('../../../probe');
const L = require('./lib.js');

forEachApp(async (app) => {
    const w = L.WORDS[app.name];
    const {page, close} = await launch(app);
    const o = {app: app.name, line: app.line, author: w.author};
    try {
        await signIn(page, w.author, {contextPath: app.contextPath});
        await page.goto(app.url(`/index.php/${app.contextPath}/submissions`));
        await idle(page);
        await page.locator('a:visible', {hasText: 'New Submission'}).first().click();
        await page.locator('#submitStep1Form').waitFor({timeout: L.T});
        await idle(page);
        const section = page.locator('select#sectionId');
        if (await section.count()) await section.selectOption({label: w.section});
        const mono = page.locator('input#isEditedVolume-0');
        if (await mono.count()) await mono.check();
        for (const b of await page.locator('#submitStep1Form input[type="checkbox"]').all()) await b.check();
        await page.locator('#submitStep1Form button.submitFormButton').click();
        await page.locator('#submitStep2Form').waitFor({timeout: L.T});
        await idle(page);
        o.id = Number(new URL(page.url()).searchParams.get('submissionId') || (page.url().match(/submissionId=(\d+)/) || [])[1]);
        if (w.genre) {
            await page.getByRole('button', {name: 'Add File'}).first().waitFor({timeout: L.T});
            await page.locator('input[type=file]').first().setInputFiles(L.PDF);
            await page.locator('.listPanel__item').getByRole('button', {name: w.genre, exact: true}).last().click({timeout: L.T});
            await L.sleep(2000);
            await page.locator('#submitStep2Form button.submitFormButton').click();
            await page.locator('#submitStep3Form').waitFor({timeout: L.T});
            await idle(page);
        }
        o.left = L.flat(await page.locator('#submitTabs .ui-tabs-active, .ui-tabs-active').first().innerText().catch(() => null), 80);
        record('a2-left-on-33', await screen(page));
        await shot(page, 'a2-left-on-33');
        o.stored = sql(app, `select sa.submission_id, sa.can_change_metadata, s.submission_progress from stage_assignments sa join submissions s on s.submission_id = sa.submission_id order by sa.stage_assignment_id desc limit 1`);
        await signOut(page);
    } catch (e) {
        o.error = L.flat(e.stack, 800);
        await shot(page, 'error').catch(() => {});
    } finally {
        record('draft33', o);
        console.log(JSON.stringify(o, null, 1));
        await close();
    }
});
