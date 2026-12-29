// Issue report docs/issues/pkp-lib-9897-recommend-similar-slow-article-pages.md (pkp/pkp-lib#9897):
// the report's Steps to reproduce, walked through the screens on PKP's default test dataset (a
// dataset fleet, harness.md "Dataset fleets"), OJS, journal `publicknowledge`. The kit builds
// nothing: the journal is made large by importing the files make-journal.js writes, on the Native
// XML Plugin's page.
//
//   MODE=import (steps 1-2)  rvaca imports the files FROM..TO (default all) on Tools › Import/Export ›
//                            "Native XML Plugin" › "Import"; then the queued jobs, which fill the
//                            search index, run with the app's jobs.php
//   MODE=read   (steps 3-5)  signed out, "Recommend Similar Articles" off: the pages of three imported
//                            articles and of the dataset's article 17 (no keywords), four views each;
//                            then rvaca ticks the plugin, and the same pages signed out
//   MODE=same                the neighbour check, reads only: with the plugin on, the first, second and
//                            last list page of five articles, each listed article with its rank
//   MODE=search              the neighbour check's other half, reads only, on the three apps: five phrases typed into the
//                            search box above the submissions list, which goes through the same query,
//                            as an editor (dbarnes), a section editor (dbuskins) and a reviewer
//                            (agallego). Runs with the fix in and out are compared line by line
//
// Reset first:  PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-lt29h-3_5 --dataset 8 --reset
// Run (3.5):    MODE=import PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt29h-3_5 PROBE_AGENT=lt29h node bin/probe.js ojs shared/playwright/checks/issues/recommend-similar-slow-article-pages/walk.js
//               then the same with MODE=read
// Run (main):   without PKP_E2E_LINE and PROBE_RUN, PROBE_FEATURE=issues-lt29h
// Facts: .reports/<feature>/lt29h/similar-<mode>[-<run>]-ojs.json
const {forEachApp, launch, signIn, signOut, record, shot, sql, outFile, serverLog} = require('../../../probe');
const L = require('./lib');
const {write} = require('./make-journal');

const MODE = process.env.MODE || 'read';
const PHRASES = {
    ojs: ['rural library', 'bacterium', 'signalling argument', 'Mwandenga Diouf', '17'],
    omp: ['survival citizenship', 'political', 'learning', 'Clark Finkel', '5'],
    ops: ['cashmere', 'job satisfaction', 'argument', 'Corino Diouf', '5'],
};
const TITLES = [1000, 2500, 4800].map((n) => `Large journal article ${n}`);

forEachApp(async (app) => {
    if (app.name !== 'ojs' && MODE !== 'search') return; // the plugin ships with OJS alone
    const {page} = await launch(app);
    page.setDefaultTimeout(60_000);
    const log = serverLog(app);
    const from = log.mark();

    if (MODE === 'import') {
        const files = write(app.line === 'stable-3_5_0' ? '3.5' : 'main', outFile('large-journal'), Number(process.env.ARTICLES || 4800));
        const last = Math.min(Number(process.env.TO || files.length), files.length);
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        for (let i = Number(process.env.FROM || 1); i <= last; i++) {
            const r = await L.importFile(page, app, files[i - 1].file);
            record('similar-import', {[`file-${i}`]: {articles: files[i - 1].articles, ...r}}, {merge: true});
            console.log(`import ${i}/${files.length}`, JSON.stringify(r));
        }
        await signOut(page);
        const jobs = await L.settleJobs(app);
        record('similar-import', {jobs}, {merge: true});
        console.log('jobs', JSON.stringify(jobs));
        return;
    }

    const id = (title) => Number(sql(app, `SELECT p.submission_id FROM publication_settings s JOIN publications p USING (publication_id) WHERE s.setting_name = 'title' AND s.setting_value = '${title}' ORDER BY 1 DESC LIMIT 1`));

    if (MODE === 'same') {
        const out = {articles: []};
        for (const n of [7, 1000, 2500, 4100, 4800]) {
            const a = id(`Large journal article ${n}`);
            const one = await L.readArticle(page, app, a, {views: 1});
            const total = Number((one.pages || '').match(/of (\d+)/)?.[1] || 0);
            out.articles.push(one);
            for (const p of [2, Math.ceil(total / 10)]) {
                if (p > 1) out.articles.push(await L.readArticle(page, app, a, {views: 1, query: `?articlesBySimilarityPage=${p}`}));
            }
            for (const r of out.articles.slice(-3)) r.ranks = L.ranks(app, a, r.ids);
        }
        out.serverLog = log.since(from).map((l) => L.flat(l, 200)).slice(0, 20);
        record('similar-same', out);
        console.log(JSON.stringify(out, null, 1));
        return;
    }

    if (MODE === 'search') {
        const out = {};
        for (const [user, address] of [['dbarnes', `editorial?currentViewId=${app.name === 'omp' ? 'active' : 'published'}`], ['dbuskins', 'editorial?currentViewId=active'], ['agallego', 'reviewAssignments']]) {
            if (user === 'agallego' && app.name === 'ops') continue; // OPS has no reviewers
            await signIn(page, user, {contextPath: app.contextPath});
            await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/${address}`), {timeout: 300_000});
            const box = page.getByRole('searchbox').first();
            out[user] = (await box.waitFor({timeout: 20_000}).then(() => true).catch(() => false)) ? [] : 'no search box';
            for (const phrase of out[user] === 'no search box' ? [] : PHRASES[app.name]) {
                out[user].push(await L.searchList(page, box, phrase));
            }
            await shot(page, `search-${user}`).catch(() => {});
            await signOut(page);
        }
        out.serverLog = log.since(from).map((l) => L.flat(l, 200)).slice(0, 20);
        record('similar-search', out);
        console.log(JSON.stringify(out, null, 1));
        return;
    }

    const targets = process.env.IDS ? process.env.IDS.split(',').map(Number) : [...TITLES.map(id), 17];
    const count = (q) => Number(sql(app, q));
    const out = {line: app.line || 'main', size: {}, off: [], on: []};
    out.size.publishedArticles = count('SELECT count(*) FROM submissions WHERE status = 3');
    if (app.line === 'stable-3_5_0') out.size.indexRows = count('SELECT count(*) FROM submission_search_object_keywords');
    if (!process.env.KEEP) {
        for (const t of targets) out.off.push(await L.readArticle(page, app, t));
        await signIn(page, 'rvaca', {contextPath: app.contextPath});
        out.pluginOn = await L.setPlugin(page, app, true);
        await signOut(page);
    }
    for (const t of targets) {
        out.on.push(await L.readArticle(page, app, t));
        await shot(page, `similar-article-${t}`).catch(() => {});
    }
    out.serverLog = log.since(from).map((l) => L.flat(l, 200)).slice(0, 20);
    record('similar-read', out);
    console.log(JSON.stringify(out, null, 1));
});
