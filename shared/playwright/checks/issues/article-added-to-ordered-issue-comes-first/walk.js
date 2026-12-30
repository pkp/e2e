// Walk of docs/issues/pkp-lib-8998-article-added-to-ordered-issue-comes-first.md
// (pkp/pkp-lib#8998, its second part) on PKP's default test dataset, OJS.
//
//   MODE=steps (default): dbarnes puts the current issue "Vol. 1 No. 2 (2014)" in order ("Order",
//     submission 17 above submission 1, "Done"), then publishes submission 5 and then submission 6
//     into it; a visitor reads the issue's page after each. Last, the way round: "Order", 5 dragged
//     to the bottom, "Done".
//   MODE=nb: the neighbours for a fix trial, which it must leave alone: submission 5 published into
//     the issue before anyone ordered it (every number stays 0); then an order saved, and 17
//     unpublished and published again (it keeps its place).
//   MODE=reach: other ways into an ordered section: 17 taken off with "Remove" and published into
//     the issue again; submission 5, published, moved to the section "Reviews" and back; and the
//     newer version of submission 1, which was waiting at "Done", published (spec U50 A29).
//
//   PROBE_FEATURE=<dataset fleet feature> PROBE_AGENT=<id> node bin/probe.js ojs \
//     shared/playwright/checks/issues/article-added-to-ordered-issue-comes-first/walk.js
//
// Reset the fleet before each run. Records: `steps-*`, `nb-*`, `reach-*`; PROBE_RUN keeps runs apart.
const {forEachApp, launch, signIn, record} = require('../../../probe');
const L = require('./lib');

const MODE = ['nb', 'reach'].includes(process.env.MODE) ? process.env.MODE : 'steps';
const A17 = /Antimicrobial/;
const A1 = /Signalling/;
const A5 = /Genetic/;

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
        console.log(`[fact] ${k}: ${JSON.stringify(facts[k]).slice(0, 2500)}`);
    };
    /** The order readers see, the order on the tab, and the stored numbers. */
    const read = (k) => step(k, async () => {
        const visitorSees = await L.readIssue(visitor.page, app, `${MODE}-${k}`);
        const tab = await (await L.openToc(page, app)).tocOutline();
        await L.snap(page, `${MODE}-${k}-tab`);
        return {visitorSees, tab, stored: L.stored(app)};
    });
    const publish = (k, id) => step(k, async () => {
        await L.openWorkflow(page, app, id);
        return L.publish(page, `${MODE}-${k}`);
    });
    const order = (k, ...args) => step(k, () => L.order(page, app, ...args));
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await read('0-start');
        if (MODE === 'nb') {
            await publish('1-publish-5-never-ordered', 5);
            await read('1-read');
        }
        await order('2-order-17-above-1', A17, A1);
        await read('2-read');
        if (MODE === 'steps') {
            await publish('3-publish-5', 5);
            await read('3-read');
            await publish('4-publish-6', 6);
            await read('4-read');
            await order('5-order-5-last', A5, A1, 'below');
            await read('5-read');
        } else if (MODE === 'nb') {
            await step('3-republish-17', async () => {
                await L.openWorkflow(page, app, 17);
                return {unpublish: await L.unpublish(page), published: await L.publish(page, 'nb-3-republish')};
            });
            await read('3-read');
        } else {
            await step('3-remove-17', () => L.removeArticle(page, app, A17));
            await publish('3-publish-17-again', 17);
            await read('3-read');
            await publish('4-publish-5', 5);
            await order('4-order-5-first', A5, A17);
            await order('4-order-5-above-1', A5, A1);
            await read('4-read');
            for (const [k, title] of [['5-section-reviews', 'Reviews'], ['5-section-articles', 'Articles']]) {
                await step(k, async () => {
                    await L.openWorkflow(page, app, 5);
                    return L.setSection(page, app, title);
                });
                await read(`${k}-read`);
            }
            await publish('6-publish-waiting-version-of-1', 1);
            await read('6-read');
        }
    } finally {
        await editor.close();
        await visitor.close();
    }
});
