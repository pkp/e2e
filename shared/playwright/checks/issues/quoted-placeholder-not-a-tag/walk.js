// pkp/pkp-lib#13770: in an email template's text, a placeholder right after a " is plain text, not a tag.
//
//   steps (default): the report's steps. dbarnes adds `Title (<version> <app>): "{$submissionTitle}"` to an email
//                    template with "Insert Content", saves, opens it again; then the email is sent and read.
//   stray:           OJS and OMP. After the same line, one Backspace right after the plain placeholder, "Save",
//                    and the email read (what an edit the tag would have stopped does).
//   nb:              read only. Templates with links and quoted titles: the tags, the links' addresses, the text
//                    the box would save, the same after typing a letter and Ctrl+Z, and what "Save" would send.
//   compose:         OJS, read only. The emails of "Decline Submission" on submission 7, as they open for the editor
//                    ("Notify Authors", then "Notify Reviewers"): how the quoted title shows there. Nothing is recorded.
//
// On an install freshly loaded from PKP's default dataset (main or stable-3_5_0):
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/quoted-placeholder-not-a-tag/walk.js [stray|nb|compose]
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, sql} = require('../../../probe');
const {flat, CASES, openTemplate, readBody, acceptReview, openTitleAbstract, post, mailsWith} = require('./lib');

const mode = process.argv[2] || 'steps';
const NEIGHBOURS = {
    ojs: ['Submission Confirmation', 'Review Reminder', 'Statistics Report Notification'],
    omp: ['Submission Confirmation', 'Review Reminder', 'Statistics Report Notification'],
    ops: ['Posted Acknowledgement', 'Statistics Report Notification'],
};

/** At the text's end: a new line `<marker> ""`, the caret between the marks, "Insert Content" › the title's "Insert". */
async function addQuotedTitle(page, manage, marker) {
    await manage.typeBody('', {keep: true});
    await page.keyboard.press('Enter');
    await page.keyboard.type(`${marker} ""`);
    await page.keyboard.press('ArrowLeft');
    const win = await manage.openInsertContent();
    const rows = await manage.insertContentRows(win);
    const row = rows.find((r) => /submissionTitle/.test(`${r.value} ${r.description}`)) || rows.find((r) => /title/i.test(r.description));
    await manage.insertPlaceholder(win, row.value);
    await win.waitFor({state: 'hidden', timeout: 30_000});
    await manage.pastSideModalCloseWindow();
    return row;
}

const last = (b) => ({tags: b.tags.slice(-4), plain: b.plain, end: b.html.slice(-260)});

forEachApp(async (app) => {
    const c = CASES[app.name];
    const facts = {line: app.line || 'main', mode, email: c.email};
    if (!['steps', 'stray', 'nb', 'compose'].includes(mode) || (mode === 'compose' && app.name !== 'ojs') || (mode === 'stray' && !c.b)) return;
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        if (mode === 'nb') {
            for (const name of NEIGHBOURS[app.name]) {
                try {
                    const manage = await openTemplate(page, app, name);
                    const read = await readBody(manage);
                    await manage.typeBody('x', {keep: true});
                    const typed = (await readBody(manage)).html !== read.html;
                    await page.keyboard.press('Control+z');
                    await idle(page);
                    const undone = await readBody(manage);
                    facts[name] = {...read, typed, undoTags: undone.tags.length, undoPlain: undone.plain.length, undoSameText: undone.html === read.html};
                    await shot(page, `nb-${name.replace(/\W+/g, '-').toLowerCase()}`, {viewport: true});
                } catch (e) {
                    facts[name] = {error: flat(e.message, 300)};
                }
            }
            return;
        }
        if (mode === 'compose') {
            await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=7`));
            await idle(page);
            await page.getByRole('button', {name: 'Decline Submission', exact: true}).last().click();
            await page.waitForURL(/\/decision\/record\//, {timeout: 30_000});
            const shown = page.locator('.composer__body').filter({visible: true});
            for (const step of ['authors', 'reviewers']) {
                const body = shown.locator('iframe').first().contentFrame().locator('body');
                await body.getByText('Developing efficacy beliefs').first().waitFor({timeout: 30_000});
                await idle(page);
                facts[step] = {
                    text: flat(await body.innerText(), 900),
                    tags: await body.locator('.pkpTag').allInnerTexts(),
                    html: await body.evaluate((b) => b.innerHTML.slice(0, 700)),
                };
                await shot(page, `compose-${step}`, {viewport: true});
                if (step === 'authors') await page.getByRole('button', {name: 'Continue', exact: true}).click();
            }
            return;
        }
        const marker = `Title (${facts.line} ${app.name} ${mode}):`;
        // Steps 1-2: the email's template as it opens.
        let manage = await openTemplate(page, app, c.email);
        facts.step2 = await readBody(manage);
        record(`${mode}-step2`, await screen(page));
        await shot(page, `${mode}-step2`, {viewport: true});
        // Step 3: the new line, with the title inserted between the marks.
        facts.inserted = await addQuotedTitle(page, manage, marker);
        facts.step3 = last(await readBody(manage));
        await shot(page, `${mode}-step3`, {viewport: true});
        if (mode === 'stray') {
            await manage.saveTemplate();
            manage = await openTemplate(page, app, c.email);
            await manage.typeBody('', {keep: true});
            await page.keyboard.press('ArrowLeft'); // past the closing mark
            await page.keyboard.press('Backspace');
            facts.strayKey = last(await readBody(manage));
        }
        // Step 4: "Save", and the template opened again.
        await manage.saveTemplate();
        manage = await openTemplate(page, app, c.email);
        facts.step4 = last(await readBody(manage));
        record(`${mode}-step4`, await screen(page));
        await manage.bodyFrame().evaluate((b) => b.ownerDocument.defaultView.scrollTo(0, b.scrollHeight));
        await shot(page, `${mode}-step4`, {viewport: true});
        facts.stored = sql(app, "select setting_value from email_templates_settings where setting_name = 'body' and locale = 'en'").slice(-300);
        // Step 5: the email is sent.
        const who = mode === 'stray' ? c.b : c.a;
        const since = new Date();
        if (app.name === 'ops') {
            await openTitleAbstract(page, app, who.id);
            facts.posted = await post(page);
        } else {
            await signOut(page);
            await signIn(page, who.user, {contextPath: app.contextPath});
            await acceptReview(page, app, who.id);
        }
        record(`${mode}-step5`, await screen(page));
        // Step 6: the email.
        facts.mails = await mailsWith(app, c.to, marker, since);
    } catch (e) {
        facts.error = String(e && e.stack ? e.stack : e).slice(0, 1200);
        record(`${mode}-error-screen`, await screen(page).catch(() => null));
        await shot(page, `${mode}-error`, {viewport: true}).catch(() => {});
    } finally {
        record(`${mode}-facts`, facts);
        await close();
        console.log(JSON.stringify(facts, null, 1).slice(0, 6000));
    }
});
