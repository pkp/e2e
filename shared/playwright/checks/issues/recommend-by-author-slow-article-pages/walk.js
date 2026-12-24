// Issue report docs/issues/pkp-lib-5887-recommend-by-author-slow-article-pages.md (pkp/pkp-lib#5887):
// the report's Steps to reproduce, walked through the screens on PKP's default test dataset (a
// dataset fleet, harness.md "Dataset fleets"), OJS, journal `publicknowledge`. The kit builds
// nothing: the journal is made large by importing the files make-journal.js writes, on the Native
// XML Plugin's page.
//
//   MODE=import (steps 1-2)  rvaca imports the files FROM..TO (default all 16) on Tools › Import/Export ›
//                            "Native XML Plugin" › "Import"
//   MODE=read   (steps 3-5)  signed out, "Recommend Articles by Author" off: the page of "The large
//                            collaboration article" (32 contributors), of "Large journal article 1000"
//                            and of the dataset's article 17, four views each; then rvaca ticks the
//                            plugin, and the same pages signed out. Leaves the plugin off again.
//                            KEEP=1 reads with the plugin as it is found on, without the off half.
// The two are separate runs because the lock on the app checkouts is held per run.
//
// Reset first:  npm run fleet-prep -- --feature issues-lt24b --dataset 2 --reset
// Run (main):   MODE=import PROBE_FEATURE=issues-lt24b PROBE_AGENT=lt24b node bin/probe.js ojs shared/playwright/checks/issues/recommend-by-author-slow-article-pages/walk.js
//               then the same with MODE=read
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt24b-3_5 in front
// Facts: .reports/<feature>/lt24b/slow-import[-<run>]-ojs.json, slow-read[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, record, shot, sql, outFile, serverLog} = require('../../../probe');
const L = require('./lib');
const {write} = require('./make-journal');

const MODE = process.env.MODE || 'read';
const MANAGER = process.env.MANAGER || 'rvaca';
const BIG = 'The large collaboration article';
const MID = 'Large journal article 1000';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return; // the plugin ships with OJS alone
    const {page} = await launch(app);
    page.setDefaultTimeout(60_000);
    const log = serverLog(app);
    const from = log.mark();

    if (MODE === 'import') {
        const files = write(app.line === 'stable-3_5_0' ? '3.5' : 'main', outFile('large-journal'), Number(process.env.ARTICLES || 4800));
        const first = Number(process.env.FROM || 1);
        const last = Number(process.env.TO || files.length);
        await signIn(page, MANAGER, {contextPath: app.contextPath});
        for (let i = first; i <= Math.min(last, files.length); i++) {
            const r = await L.importFile(page, app, files[i - 1].file);
            record('slow-import', {[`file-${i}`]: {articles: files[i - 1].articles, ...r}}, {merge: true});
            console.log(`import ${i}/${files.length}`, JSON.stringify(r));
        }
        await signOut(page);
        return;
    }

    const id = (title) => Number(sql(app, `SELECT p.submission_id FROM publication_settings s JOIN publications p USING (publication_id) WHERE s.setting_name = 'title' AND s.setting_value = '${title}' ORDER BY 1 DESC LIMIT 1`));
    const targets = process.env.IDS ? process.env.IDS.split(',').map(Number) : [id(BIG), id(MID), ...(app.dataset ? [17] : [])];
    const out = {line: app.line || 'main', size: {}, off: [], on: []};
    out.size.publishedArticles = Number(sql(app, 'SELECT count(*) FROM submissions WHERE status = 3'));
    out.size.contributors = Number(sql(app, 'SELECT count(*) FROM authors'));
    out.size.authorSettings = Number(sql(app, 'SELECT count(*) FROM author_settings'));
    out.indexes = sql(app, app.line === 'mariadb' || app.line === 'mysql'
        ? "SELECT DISTINCT index_name FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'author_settings' ORDER BY 1"
        : "SELECT indexname FROM pg_indexes WHERE tablename = 'author_settings' ORDER BY 1").split('\n');
    out.jobs = await L.settleJobs(page, app);

    if (!process.env.KEEP) {
        for (const t of targets) out.off.push(await L.readArticle(page, app, t));
        await signIn(page, MANAGER, {contextPath: app.contextPath});
        out.pluginOn = await L.setPlugin(page, app, true);
        await signOut(page);
    }
    for (const t of targets) {
        out.on.push(await L.readArticle(page, app, t));
        await shot(page, `slow-article-${t}`).catch(() => {});
    }
    if (!process.env.KEEP) {
        await signIn(page, MANAGER, {contextPath: app.contextPath});
        out.pluginOffAgain = await L.setPlugin(page, app, false);
        await signOut(page);
    }
    out.serverLog = log.since(from).map((l) => L.flat(l, 200)).slice(0, 20);
    record('slow-read', out);
    console.log(JSON.stringify(out, null, 1));
});
