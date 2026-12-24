// Walk of docs/issues/U63-OJS13-command-line-pubmed-issue-export-fails.md on PKP's default test dataset (OJS):
// the PubMed tool's `issue 1` on the server's command line, then the same issue on the tool's "Export Issues" tab.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/pubmed-command-line-issue-export-fails/walk.js
// With the argument `nb` (the fix's neighbours, no browser): `articles 1 17`, an issue number the journal lacks,
// neither form, and issue 2 (unpublished, no articles). It changes nothing, so it needs no reset.
// Facts: .reports/<feature>/<agent>/{walk,nb}[-<run>]-ojs.json
const {forEachApp, launch, signIn, screen, shot, record, outFile} = require('../../../probe');
const L = require('./lib');

const NB = process.argv.includes('nb');

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const f = {line: app.line || 'main'};
    if (NB) {
        f.articles = L.pubmedCli(app, outFile('articles.xml'), ['articles', '1', '17']);
        f.unknownIssue = L.pubmedCli(app, outFile('unknown.xml'), ['issue', '999999']);
        f.neitherForm = L.pubmedCli(app, outFile('neither.xml'), []);
        f.emptyIssue = L.pubmedCli(app, outFile('issue2.xml'), ['issue', '2']);
        record('nb', f);
        console.log(JSON.stringify(f, null, 1));
        return;
    }
    f.s1 = L.pubmedCli(app, outFile('issue.xml'), ['issue', '1']);                          // 1
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'rvaca', {contextPath: app.contextPath});                        // 2
        f.s2 = {issues: await L.openExportIssues(page, app)};
        record('step2-export-issues', await screen(page));
        await shot(page, 'step2-export-issues');
        f.s3 = await L.exportIssueOnScreen(page, 'Vol. 1 No. 2 (2014)', outFile('issue-web.xml'));   // 3
        f.sameFile = !!(f.s1.file.sha1 && f.s3.file && f.s1.file.sha1 === f.s3.file.sha1);
    } catch (e) {
        f.error = L.flat(e.stack, 900);
        await shot(page, 'walk-error').catch(() => {});
    } finally {
        record('walk', f);
        console.log(JSON.stringify(f, null, 1));
        await close();
    }
});
