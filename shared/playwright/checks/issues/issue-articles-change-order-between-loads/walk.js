// Walk of docs/issues/pkp-lib-12136-issue-articles-change-order-between-loads.md
// (pkp/pkp-lib#12136) on PKP's default test dataset, OJS.
//
//   MODE=steps (default): a visitor loads the current issue "Vol. 1 No. 2 (2014)", whose
//     articles nobody ever ordered; dbarnes publishes the newer version of the article listed
//     first (submission 1); the visitor loads the page again; dbarnes unpublishes and publishes
//     submission 17 with nothing changed; the visitor and dbarnes ("Table of Contents") read
//     the order again.
//   MODE=nb: the neighbour for a fix trial: dbarnes first saves an order of their own
//     ("Order", submission 17 above submission 1, "Done"), then unpublishes and publishes
//     submission 17: the saved order must hold.
//   MODE=draft: a separate fault the fix leaves as it is: the same saved order, then dbarnes
//     publishes submission 1's version 1.1, which existed before "Done" and still has `seq` 0.
//
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js ojs \
//     shared/playwright/checks/issues/issue-articles-change-order-between-loads/walk.js
//
// Reset the fleet before each run. Records: `steps-*`, `nb-*`, `draft-*`; PROBE_RUN keeps runs apart.
const {forEachApp, launch, signIn, record} = require('../../../probe');
const L = require('./lib');

const MODE = ['nb', 'draft'].includes(process.env.MODE) ? process.env.MODE : 'steps';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const facts = {line: app.line || 'main', mode: MODE};
    const editor = await launch(app);
    const visitor = await launch(app);
    const page = editor.page;
    const step = async (k, fn) => {
        try {
            facts[k] = await fn();
        } catch (e) {
            facts[k] = {error: L.flat(e.message, 500)};
            await L.snap(page, `${MODE}-${k}-error`);
        }
        record(`${MODE}-facts`, facts);
        console.log(`[fact] ${k}: ${JSON.stringify(facts[k]).slice(0, 1200)}`);
    };
    const read = (k) => step(k, async () => ({...(await L.readIssue(visitor.page, app, `${MODE}-${k}`)), stored: L.stored(app)}));
    const toc = (k) => step(k, async () => {
        const outline = await (await L.openToc(page, app)).tocOutline();
        await L.snap(page, `${MODE}-${k}`);
        return outline;
    });
    const republish = (k) => step(k, async () => {
        await L.openWorkflow(page, app, L.SECOND);
        return {unpublish: await L.unpublish(page), published: await L.publish(page)};
    });
    const publishNewVersion = (k) => step(k, async () => {
        await L.openWorkflow(page, app, L.FIRST);
        await L.snap(page, `${MODE}-2-workflow`);
        return L.publish(page);
    });
    try {
        await read('1-visitor');
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await toc('1-toc');
        if (MODE !== 'steps') {
            await step('2-order', async () => {
                const win = await L.openToc(page, app);
                const titles = (await win.tocOutline()).filter((t) => !t.startsWith('# '));
                await win.tocOrdering().start();
                await win.dragArticle(titles.find((t) => /Antimicrobial/.test(t)), titles.find((t) => /Signalling/.test(t)), 'above');
                await L.sleep(800);
                const status = (await win.tocOrdering().done()).status();
                await L.sleep(800);
                return {status, outline: await win.tocOutline()};
            });
            await read('3-visitor');
            if (MODE === 'nb') await republish('4-republish-17');
            else await publishNewVersion('4-publish-new-version-of-1');
        } else {
            await publishNewVersion('2-publish-new-version-of-1');
            await read('3-visitor');
            await republish('4-republish-17');
        }
        await read('5-visitor');
        await toc('5-toc');
    } finally {
        await editor.close();
        await visitor.close();
    }
});
