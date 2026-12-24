// PR review of pkp/pkp-lib#14098 round 2 (pkp/ui-library#1113): the response view's box with the submitter's name
// and the date, by role. OJS on PKP's default test dataset, submission 13, after the kept walk (MODE=walk) of
// ../../issues/assistant-completed-author-response-reads-submitted/walk.js (response modified and complete).
//   editor     the view (name, "Once you have read …", "Completed on:") and the "Modify Author Response" window's own line
//   reverted   the editor presses "Revert Decision": the assistant's table and view read "Submitted on" again
//
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/sync/pkp-lib-14114/view.js
const {forEachApp, launch, signIn, record, shot, idle} = require('../../../probe');
const H = require('../../issues/assistant-completed-author-response-reads-submitted/lib.js');

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const c = H.CASE;
    const facts = {};
    const say = (k, v) => { facts[k] = v; console.log(`[view] ${k}: ${JSON.stringify(v)}`); };
    const as = async (username, fn) => {
        const {page, close} = await launch(app);
        try {
            await signIn(page, username, {contextPath: app.contextPath});
            await H.openWorkflow(page, app, c.id, {entry: 'Review Round 1'});
            return await fn(page);
        } finally {
            await close();
        }
    };
    await as(c.editor.username, async (p) => {
        const win = await H.openView(p, c.author.name);
        say('editor-view', await H.readView(win));
        await win.openModify();
        await H.sleep(1000);
        const dialog = p.getByRole('dialog').last();
        say('editor-modify', {text: H.flat(await dialog.innerText(), 900), fields: await dialog.getByRole('checkbox').count()});
        await shot(p, 'view-editor-modify');
        await H.openWorkflow(p, app, c.id, {entry: 'Review Round 1'});
        const t = new (H.ARP().AuthorResponseTable)(p);
        await t.openRowMenu(c.author.name);
        await p.getByRole('menuitem', {name: 'Revert Decision', exact: true}).click();
        const ask = p.getByRole('dialog').filter({hasText: 'Revert Decision'}).last();
        const answered = p.waitForResponse((r) => /\/confirmation$/.test(new URL(r.url()).pathname), {timeout: H.T});
        await ask.getByRole('button', {name: 'Revert Decision', exact: true}).click();
        say('revert', (await answered).status());
        await idle(p);
    });
    await as(c.assistant.username, async (p) => {
        say('reverted-table', await H.readTable(p));
        say('reverted-view', await H.readView(await H.openView(p, c.author.name)));
        await shot(p, 'view-assistant-reverted');
    });
    record('facts-view', facts);
});
