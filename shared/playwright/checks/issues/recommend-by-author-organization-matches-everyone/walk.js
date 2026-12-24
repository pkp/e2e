// Issue report docs/issues/pkp-lib-5887-recommend-by-author-organization-matches-everyone.md (found on
// pkp/pkp-lib#5887): the report's Steps to reproduce, walked through the screens on PKP's default test
// dataset (a dataset fleet, harness.md "Dataset fleets"), OJS `main`, journal `publicknowledge`. The kit
// builds nothing: the journal is made large by importing the files make-journal.js writes.
//
//   MODE=import  (step 1)     rvaca imports the files FROM..TO (default all 16) on Tools › Import/Export ›
//                             "Native XML Plugin" › "Import"
//   MODE=steps   (steps 2-4)  dbarnes adds "The Reading Group", "Organization or group", to submission 5
//                             "Genetic transformation of forest trees" and publishes it in "Vol. 1 No. 2
//                             (2014)"; rvaca ticks "Recommend Articles by Author"
//   MODE=read    (steps 5-6)  signed out, queue empty: article 5's page, then the control, article 17's (one person),
//                             three views each, with the plugin's list if there is one
//
// MODE=steps and MODE=read need no large journal: on the dataset alone (the list check of the Proposed
// fix, with the fix of pkp/e2e#208 in, which makes the list show) they read which articles are listed.
// There PERSON=1 also adds article 17's contributor, Vajiheh Karbasizaed, to submission 5 before it is
// published, so articles 5 and 17 share a person and must list each other.
//
// Reset first:  npm run fleet-prep -- --feature issues-lt24b --dataset 2 --reset
// Run:          MODE=import PROBE_FEATURE=issues-lt24b PROBE_AGENT=lt24b node bin/probe.js ojs shared/playwright/checks/issues/recommend-by-author-organization-matches-everyone/walk.js
//               then the same with MODE=steps and MODE=read
// Facts: .reports/<feature>/lt24b/org-<mode>[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, record, shot, sql, outFile, serverLog} = require('../../../probe');
const L = require('./lib');
const {write} = require('./make-journal');

const MODE = process.env.MODE || 'read';
const ISSUE = /Vol\. 1 No\. 2 \(2014\)/;

forEachApp(async (app) => {
    if (app.name !== 'ojs') return; // the plugin ships with OJS alone
    const {page} = await launch(app);
    page.setDefaultTimeout(60_000);
    const out = {mode: MODE};

    if (MODE === 'import') {
        const files = write('main', outFile('large-journal'), 4800);
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        for (let i = Number(process.env.FROM || 1); i <= Math.min(Number(process.env.TO || files.length), files.length); i++) {
            const r = await L.importFile(page, app, files[i - 1].file);
            record('org-import', {[`file-${i}`]: {articles: files[i - 1].articles, ...r}}, {merge: true});
            console.log(`import ${i}/${files.length}`, JSON.stringify(r));
        }
        await signOut(page);
        return;
    }
    if (MODE === 'steps') {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        out.contributors = await L.addContributor(page, app, 5, {organization: 'The Reading Group', country: 'Canada'});
        if (process.env.PERSON) out.person = await L.addContributor(page, app, 5, {given: 'Vajiheh', family: 'Karbasizaed', email: 'lt24b@mailinator.com', country: 'Canada'});
        out.published = await L.publish(page, app, 5, ISSUE);
        await signOut(page);
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        out.plugin = await L.setPlugin(page, app, true);
        await signOut(page);
    }
    if (MODE === 'read') {
        out.articles = Number(sql(app, 'SELECT count(*) FROM submissions WHERE status = 3'));
        out.jobs = await L.settleJobs(page, app);
        const log = serverLog(app);
        const from = log.mark();
        out.read = [];
        for (const id of [5, 17]) {
            out.read.push(await L.readArticle(page, app, id, 3));
            await shot(page, `org-article-${id}`).catch(() => {});
        }
        out.serverLog = log.since(from).map((l) => L.flat(l, 200)).slice(0, 10);
    }
    record(`org-${MODE}`, out);
    console.log(JSON.stringify(out, null, 1));
});
