// Issue report: a reader whose comment the server refuses is told only "An unexpected error has occurred".
// Runs on a dataset fleet (PKP's default test dataset, OJS), freshly reset; `ore` with PKP_E2E_LINE=ore in front:
//   PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/refused-comment-gives-no-reason/walk.js
// The Steps: dbarnes turns comments on; zwoods posts one comment on article 17 (control: stored), types a second one;
// dbarnes unpublishes 17; zwoods presses "Submit". EIDOS=1 takes them under Eidos. DELETED=1 deletes 17 after the
// unpublish (with the request the dashboard's "Delete" sends).
// VERSION=1 publishes a new version of 17 in place of the unpublish (by API requests), the second case on `ore`.
const {forEachApp, launch, signIn, shot, record} = require('../../../probe');
const L = require('./lib.js');
forEachApp(async (app) => {
    const eidos = Boolean(process.env.EIDOS), out = {}, editor = await launch(app), reader = await launch(app);
    try {
        await signIn(editor.page, 'dbarnes', {contextPath: app.contextPath});
        await signIn(reader.page, 'zwoods', {contextPath: app.contextPath});
        out.comments = await L.enableComments(editor.page, app);
        if (eidos) out.eidos = await L.useEidos(editor.page, app);
        const block = await L.openArticle(reader.page, app, 17, eidos), box = block.getByRole('textbox').first();
        await box.fill('A first comment');
        out.published = await L.submit(reader.page, block, eidos);
        await box.fill('A second comment');
        if (process.env.VERSION) out.version = await L.publishNewVersion(editor.page, app, 17);
        else out.unpublish = await L.unpublish(editor.page, app, 17);
        if (process.env.DELETED) {
            out.deleted = await editor.page.evaluate(async (url) => (await fetch(url, {method: 'DELETE', headers: {'X-Csrf-Token': pkp.currentUser.csrfToken}})).status,
                app.url(`/index.php/${app.contextPath}/api/v1/submissions/17`));
        }
        out.refused = await L.submit(reader.page, block, eidos);
        await shot(reader.page, 'refused');
        const again = await L.openArticle(reader.page, app, 17, eidos);
        out.reloaded = {title: await reader.page.title(), ...(await L.readBlock(reader.page, again))};
    } finally { record('walk', out); console.log(JSON.stringify(out, null, 1)); await editor.close(); await reader.close(); }
});
