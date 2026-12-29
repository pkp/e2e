// Walk of docs/issues/pkp-lib-10251-pubmed-export-unpublished-article-refused.md (from pkp/pkp-lib#10251) on PKP's
// default test dataset, OJS only (OMP and OPS have no PubMed tool), as the dataset's `dbarnes`:
//   1-2. Tools › "PubMed XML Export Plugin" › "Export Articles"
//   3-4. "Select All", "Export Articles"
//   5.   the tool again, submissions 17 (published) and 9 (in Production) ticked, "Export Articles"
//   then 9 alone, and the control: 1 and 17, the two published ones
// Arguments, each run alone:
//   issues  "Export Issues": an issue made on screen with no "Date Published", 9 scheduled in it (main: and 5
//           published in it, "Assign To Future Issue and Publish Immediately"), then it and the published issue
//           ticked, and it alone. Then unpublished articles that borrow an issue's date: 6 scheduled in the
//           dataset's unpublished issue, which has one, and 15 given the published issue on its publication
//           page without being published. Reset first.
//   nb      the fix's neighbours, read only: the Native XML Plugin's list, the files of 1 and 17 and of the
//           published issue, search and the section filter on the PubMed list, the dashboard's "Published"
//           view. On freshly loaded data.
//   stage   main only: submission 19, alone in its section, published in the published issue as a version that is
//           not the Version of Record; is it offered on "Export Articles", and what does "Export Issues" do with
//           that issue? Reset first.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/pubmed-export-unpublished-article-refused/walk.js [issues|nb|stage]
// Facts:        .reports/<feature>/<agent>/{steps,issues,nb,stage}[-<run>]-ojs.json
const {forEachApp, launch, signIn, screen, shot, record, outFile, idle} = require('../../../probe');
const L = require('./lib');

const MODE = ['issues', 'nb', 'stage'].find((m) => process.argv.includes(m)) || 'steps';
const PUBMED = 'PubMed XML Export Plugin';

async function steps(page, app, f) {
    await L.openTool(page, app, PUBMED, 'Export Articles');                                 // 2
    f.s2 = await L.readList(page);
    record('step2-list', await screen(page));
    await shot(page, 'step2-list');
    await L.panel(page).getByRole('button', {name: 'Select All', exact: true}).click();     // 3
    await L.sleep(500);
    f.s3 = {ticked: (await L.readList(page)).rows.filter((r) => r.ticked).length};
    f.s4 = await L.exportArticles(page, app, outFile('step4.xml'));                         // 4
    record('step4-answer', await screen(page));
    await shot(page, 'step4-answer');
    await L.openTool(page, app, PUBMED, 'Export Articles');                                 // 5
    f.s5 = {ticked: {17: await L.tick(page, 17), 9: await L.tick(page, 9)}};
    Object.assign(f.s5, await L.exportArticles(page, app, outFile('step5.xml')));
    await L.openTool(page, app, PUBMED, 'Export Articles');
    f.alone = {ticked: {9: await L.tick(page, 9)}};
    if (f.alone.ticked[9]) Object.assign(f.alone, await L.exportArticles(page, app, outFile('alone.xml')));
    await L.openTool(page, app, PUBMED, 'Export Articles');
    f.control = {ticked: {1: await L.tick(page, 1), 17: await L.tick(page, 17)}};
    Object.assign(f.control, await L.exportArticles(page, app, outFile('control.xml')));
}

async function issues(page, app, f) {
    f.issue = await L.createIssue(page, app);
    f.scheduled = await L.putInFutureIssue(page, app, 9, L.NEW_ISSUE, 'Assign To Future Issue and Schedule Only', 'scheduled-9');
    if (!L.is35(app)) {
        f.publishedInFuture = await L.putInFutureIssue(page, app, 5, L.NEW_ISSUE, 'Assign To Future Issue and Publish Immediately', 'published-5');
    }
    f.both = await L.exportIssues(page, app, [L.PUBLISHED_ISSUE, L.NEW_ISSUE], outFile('issues-both.xml'));
    await shot(page, 'issues-both');
    f.newAlone = await L.exportIssues(page, app, [L.NEW_ISSUE], outFile('issues-new.xml'));
    f.scheduledDated = await L.putInFutureIssue(page, app, 6, L.DATED_ISSUE, 'Assign To Future Issue and Schedule Only', 'scheduled-6');
    f.datedIssue = await L.exportIssues(page, app, [L.DATED_ISSUE], outFile('issues-dated.xml'));
    f.assigned = await L.assignPublishedIssue(page, app, 15);
    await L.openTool(page, app, PUBMED, 'Export Articles');
    f.list = (await L.readList(page)).rows.map((r) => r.id);
    f.assigned.ticked = await L.tick(page, 15);
    if (f.assigned.ticked) f.assigned.export = await L.exportArticles(page, app, outFile('assigned-15.xml'));
}

async function nb(page, app, f) {
    await L.openTool(page, app, 'Native XML Plugin', 'Export Articles');
    f.native = (await L.readList(page)).rows.map((r) => r.id);
    await L.openTool(page, app, PUBMED, 'Export Articles');
    f.pubmed = (await L.readList(page)).rows.map((r) => r.id);
    for (const id of [1, 17]) await L.tick(page, id);
    f.articles = await L.exportArticles(page, app, outFile('nb-articles.xml'));
    f.issue = await L.exportIssues(page, app, [L.PUBLISHED_ISSUE], outFile('nb-issue.xml'));
    f.emptyIssue = await L.exportIssues(page, app, [L.FUTURE_ISSUE], outFile('nb-empty.xml'));
    await L.openTool(page, app, PUBMED, 'Export Articles');
    const search = L.panel(page).getByRole('searchbox').or(L.panel(page).locator('input[type="search"]')).first();
    for (const phrase of ['Antimicrobial', 'Hansen']) {
        await search.fill(phrase);
        await search.press('Enter');
        await L.sleep(1500);
        await idle(page);
        f[`search ${phrase}`] = await L.panel(page).locator('input[name="selectedSubmissions[]"]').evaluateAll((a) => a.map((e) => Number(e.value)));
    }
    await search.fill('');
    await search.press('Enter');
    await L.sleep(1500);
    await L.panel(page).getByRole('button', {name: /^Filters?$/}).first().click();
    await L.panel(page).getByRole('button', {name: 'Reviews', exact: false}).first().click();
    await L.sleep(1500);
    await idle(page);
    f.sectionReviews = await L.panel(page).locator('input[name="selectedSubmissions[]"]').evaluateAll((a) => a.map((e) => Number(e.value)));
    await shot(page, 'nb-filter');
    f.publishedView = await L.readPublishedView(page, app);
    await shot(page, 'nb-published-view');
}

async function stage(page, app, f) {
    if (L.is35(app)) throw new Error('3.5 has no version stages');
    f.published = await L.putInFutureIssue(page, app, 19, L.PUBLISHED_ISSUE, 'Assign To Current/Back Issue', 'stage-19', 'PMUR');
    await L.openTool(page, app, PUBMED, 'Export Articles');
    f.list = (await L.readList(page)).rows.map((r) => r.id);
    f.ticked = await L.tick(page, 19);
    if (f.ticked) f.article = await L.exportArticles(page, app, outFile('stage-article.xml'));
    f.issue = await L.exportIssues(page, app, [L.PUBLISHED_ISSUE], outFile('stage-issue.xml'));
    await shot(page, 'stage-issue');
}

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const f = {line: app.line || 'main', run: process.env.PROBE_RUN || null, mode: MODE};
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});                      // 1
        await {steps, issues, nb, stage}[MODE](page, app, f);
    } catch (e) {
        f.error = L.flat(e.stack, 1200);
        await shot(page, `${MODE}-error`).catch(() => {});
    } finally {
        record(MODE, f);
        console.log(JSON.stringify(f, null, 1));
        await close();
    }
});
