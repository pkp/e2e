// Issue report: under Eidos the preview of an unpublished article offers the form to add a comment.
// Runs on a dataset fleet (PKP's default test dataset, OJS), freshly reset:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/eidos-preview-offers-comment-form/walk.js
// The Steps as dbarnes: comments on; the preview of 12 under the Default Theme (control: no form); Eidos ticked and
// chosen; 12's preview, "Comments" tab; article 17, published (control: the form). It posts nothing unless SUBMIT=1,
// which presses "Submit comment" on the preview too.
const {forEachApp, launch, signIn, shot, record} = require('../../../probe');
const L = require('./lib.js');
forEachApp(async (app) => {
    const out = {}, {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        out.comments = await L.enableComments(page, app);
        out.defaultTheme = await L.readBlock(page, await L.openArticle(page, app, 12, false));
        out.eidos = await L.useEidos(page, app);
        const block = await L.openArticle(page, app, 12, true);
        out.preview = await L.readBlock(page, block);
        await shot(page, 'preview');
        if (process.env.SUBMIT && out.preview.boxes) {
            await block.getByRole('textbox').fill('A comment on the preview');
            out.submit = await L.submit(page, block, true);
        }
        out.published = await L.readBlock(page, await L.openArticle(page, app, 17, true));
    } finally { record('walk', out); console.log(JSON.stringify(out, null, 1)); await close(); }
});
