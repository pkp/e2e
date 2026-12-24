// PR review of pkp/pkp-lib#14126, item 1's second half: a reader has an article open and types a comment, the article
// is unpublished, the comment is refused. What does the window say, and is the text kept? OJS, each theme of the line
// (Eidos on `main` only).
//   PROBE_FEATURE=sync PROBE_AGENT=pr14126 node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-14126/unpublished-while-open.js
//   `ore`: the same with PKP_E2E_LINE=ore PROBE_FEATURE=sync-ore
// Fixed when `window` gives the server's reason (`body`) in place of "An unexpected error has occurred."
const path = require('path');
const ROOT = path.resolve(__dirname, '../../../../..');
const {forEachApp, launch, signIn, shot, record, idle, tag} = require(path.join(ROOT, 'shared/playwright/probe'));
const ore = process.env.PKP_E2E_LINE === 'ore';

forEachApp(async (app) => {
    const {PublishScreen} = require(path.join(ROOT, ore ? 'lines/ore' : '', 'apps/ojs/playwright/pages/PublishSchedulePages.js'));
    const out = {};
    for (const theme of ore ? ['default'] : ['default', 'eidos']) {
        const T = tag(theme === 'eidos' ? 'uwe' : 'uwd'), eidos = theme === 'eidos';
        const user = (k, role) => ({username: `${T}${k}`, givenName: k, familyName: 'Probe', email: `${T}${k}@mail.test`, roles: [role]});
        await app.api.createContext({tag: T, enablePublicComments: true, users: [user('mg', 'manager'), user('au', 'author'), user('ra', 'reader')],
            ...(eidos ? {plugins: {eidostheme: {enabled: true}}, theme: 'eidos'} : {})});
        const article = await app.api.createSubmission({tag: `${T}s`, context: T, submitter: `${T}au`, title: `Article ${T}`, submitted: true, published: true});
        const manager = await launch(app), reader = await launch(app), page = reader.page;
        try {
            await signIn(manager.page, `${T}mg`);
            await signIn(page, `${T}ra`);
            await page.goto(app.url(`/index.php/${T}/article/view/${article.submissionId}`));
            await idle(page);
            if (eidos) await page.locator('.article-tabs-list-triggers').getByRole('tab', {name: /^\s*Comments\b/}).click();
            const block = page.locator(eidos ? '.article-tab-comments' : '#public-comments');
            const box = block.getByRole('textbox').first();
            const send = async (text) => {
                await box.fill(text);
                const answered = page.waitForResponse((r) => /\/api\/v1\/comments$/.test(r.url()) && r.request().method() === 'POST');
                await block.getByRole('button', {name: eidos ? 'Submit comment' : 'Submit', exact: true}).click();
                const answer = await answered;
                await page.waitForTimeout(1200);
                const dialog = page.getByRole('dialog').last();
                const window = (await dialog.isVisible()) ? (await dialog.innerText()).replace(/\s+/g, ' ').trim() : null;
                await shot(page, `${theme}-${answer.status()}`);
                if (window) await dialog.getByRole('button', {name: 'OK', exact: true}).click();
                return {status: answer.status(), body: answer.ok() ? 'stored' : await answer.json(), window,
                    box: await box.inputValue({timeout: 5000}), listed: await block.getByText(text, {exact: true}).count()};
            };
            const published = await send(`Before ${T}`);
            const screen = new PublishScreen(manager.page, T);
            await screen.gotoWorkflow(article.submissionId);
            await screen.unpublish();
            out[theme] = {published, unpublished: await send(`After ${T}`)};
        } finally {
            await manager.close();
            await reader.close();
        }
    }
    record('unpublished-while-open', out);
    console.log(JSON.stringify(out, null, 1));
});
