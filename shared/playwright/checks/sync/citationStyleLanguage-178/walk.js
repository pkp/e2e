// PR review of pkp/pkp-lib#13642 (pkp/citationStyleLanguage#178, pkp/ops#1637): the citation's
// `region` under "How to Cite" has the heading as its name, before and after another format is
// chosen, in English and French. Signed out, on PKP's test dataset; `rvaca` ticks the plugin first.
//
// Reset first:  npm run fleet-prep -- --feature sync-a11y --dataset 7 --reset
// Run:          PROBE_FEATURE=sync-a11y PROBE_AGENT=region PROBE_RUN=<base|head> node bin/probe.js all shared/playwright/checks/sync/citationStyleLanguage-178/walk.js
const {forEachApp, launch, signIn, signOut, record, idle} = require('../../../probe');
const {CitationStyleSettings} = require('../../../pages/ArticleLandingPages');

const ITEM = {ojs: 'article/view/17', ops: 'preprint/view/2', omp: 'catalog/book/5'};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const facts = {};
    const read = async (k) => {
        const out = page.locator('#citationOutput');
        await out.waitFor({state: 'visible', timeout: 20000});
        facts[k] = {
            aria: (await out.ariaSnapshot()).split('\n')[0],
            labelledby: await out.getAttribute('aria-labelledby'),
            targets: await page.locator('[id="howToCiteHeading"]').count(),
            text: (await out.innerText()).slice(0, 60),
        };
        console.log(`${app.name} ${k}: ${JSON.stringify(facts[k])}`);
    };
    try {
        await signIn(page, 'rvaca');
        const settings = new CitationStyleSettings(page, app.contextPath);
        await settings.openPlugins();
        if (!(await settings.enabledBox().isChecked())) await settings.setEnabled(true);
        await signOut(page);
        for (const locale of ['en', 'fr_CA']) {
            await page.goto(app.url(`/index.php/${app.contextPath}/${locale}/${ITEM[app.name]}`));
            await idle(page);
            await read(`${locale} load`);
        }
        await page.locator('[aria-controls="cslCitationFormats"]').click();
        await page.locator('#cslCitationFormats a[data-load-citation]').filter({hasText: 'Chicago'}).first().click();
        await sleep(1500);
        await read('fr_CA Chicago chosen');
    } finally {
        record(`facts-${process.env.PROBE_RUN || 'run'}`, facts);
        await close();
    }
});
