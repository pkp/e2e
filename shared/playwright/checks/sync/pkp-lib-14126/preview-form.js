// PR review of pkp/pkp-lib#14126, item 1: Eidos offers the comment form on the preview of an article that has no
// published version, and the post is refused under a general error. OJS only (Eidos is an OJS theme).
//   PROBE_FEATURE=sync PROBE_AGENT=pr14126 node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-14126/preview-form.js
// Fixed when `preview` reads no box, or a window that gives the reason; `published` must keep its box and answer 200.
const path = require('path');
const ROOT = path.resolve(__dirname, '../../../../..');
const {forEachApp, launch, signIn, shot, record, idle, tag} = require(path.join(ROOT, 'shared/playwright/probe'));

forEachApp(async (app) => {
    const T = tag('pf');
    await app.api.createContext({tag: T, enablePublicComments: true, plugins: {eidostheme: {enabled: true}}, theme: 'eidos',
        users: [{username: `${T}mg`, givenName: 'Mara', familyName: 'Probe', email: `${T}mg@mail.test`, roles: ['manager']},
            {username: `${T}au`, givenName: 'Ana', familyName: 'Probe', email: `${T}au@mail.test`, roles: ['author']}]});
    const make = (k, extra) => app.api.createSubmission({tag: `${T}${k}`, context: T, submitter: `${T}au`, title: `Article ${k} ${T}`, submitted: true, ...extra});
    const articles = {preview: await make('u', {}), published: await make('p', {published: true})};
    const out = {T};
    const {page, close} = await launch(app);
    try {
        await signIn(page, `${T}mg`);
        for (const [name, article] of Object.entries(articles)) {
            await page.goto(app.url(`/index.php/${T}/article/view/${article.submissionId}`));
            await idle(page);
            await page.locator('.article-tabs-list-triggers').getByRole('tab', {name: /^\s*Comments\b/}).click();
            const tab = page.locator('.article-tab-comments');
            await tab.getByText('There are no comments on this publication yet.').waitFor();
            const boxes = await tab.getByRole('textbox').count();
            out[name] = {boxes, tab: (await tab.innerText()).replace(/\s+/g, ' ').trim()};
            if (boxes) {
                await tab.getByRole('textbox').fill(`A comment ${T}`);
                const answered = page.waitForResponse((r) => /\/api\/v1\/comments$/.test(r.url()) && r.request().method() === 'POST');
                await tab.getByRole('button', {name: 'Submit comment', exact: true}).click();
                const answer = await answered;
                await idle(page);
                await page.waitForTimeout(800);
                const dialog = page.getByRole('dialog').last();
                const shown = await dialog.isVisible();
                out[name].status = answer.status();
                out[name].window = shown ? (await dialog.innerText()).replace(/\s+/g, ' ').trim() : null;
            }
            await shot(page, name);
        }
    } finally {
        record('preview-form', out);
        console.log(JSON.stringify(out, null, 1));
        await close();
    }
});
