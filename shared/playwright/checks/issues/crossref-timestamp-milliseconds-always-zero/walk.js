// Issue report docs/issues/pkp-lib-13042-crossref-timestamp-milliseconds-always-zero.md (from pkp/pkp-lib#13042):
// the report's Steps to reproduce, walked through the screens on PKP's default test dataset (a dataset fleet,
// harness.md "Dataset fleets"), context `publicknowledge`, as the dataset's own `dbarnes`. OJS (articles 1 and 17,
// issue 1) and OPS (preprints 2 and 17); OMP has no Crossref plugin. Nothing is ever deposited: the timestamp is
// read in the file "Export DOIs" gives, which the same filter writes as it does a deposit.
//
//   1 sign in; 2 "Crossref Manager Plugin" on; 3 DOIs › "Setup": "Issues" [OJS], prefix 10.1234; 4 "Registration":
//   Crossref and the depositor; 5 "Assign DOIs" on the two works [OJS: and on issue 1]; 6 "Export DOIs" on the
//   first alone; 7 "Export DOIs" on 17 alone.
//
// Argument `neighbour` (after a steps walk, without a reset, and it changes nothing): exports 17 alone and keeps the
// file without its timestamp and batch number, to compare the rest with the fix in and out.
// On 3.5 the export is checked against Crossref's schema online: the script lets that one fetch out (lib.js
// schemaProxy) and nothing else.
//
//   npm run fleet-prep -- --feature <feature> --apps ojs,ops --dataset <n> --reset
//   PROBE_FEATURE=<feature> PROBE_AGENT=walk node bin/probe.js all shared/playwright/checks/issues/crossref-timestamp-milliseconds-always-zero/walk.js [neighbour]
//   3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, a 3.5 fleet's feature, PROBE_RUN=r35.
//   The fix: node bin/try-fix.js apply …/fix-ojs.diff ojs; … fix-ops.diff ops (PROBE_RUN=fix, nb-in; nb-out with it out)
const fs = require('fs');
const {forEachApp, launch, signIn, record, outFile} = require('../../../probe');
const L = require('./lib');

const NEIGHBOUR = process.argv.includes('neighbour');
const WORKS = {ojs: [1, 17], ops: [2, 17]};
const ISSUE = 1; // "Vol. 1 No. 2 (2014)", which holds articles 1 and 17

forEachApp(async (app) => {
    const works = WORKS[app.name];
    if (!works) {
        console.log(`[walk] ${app.name}: no Crossref plugin; skipped`);
        return;
    }
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const {DoisPage} = require('../../../pages/DoisPages.js');
    const pre = NEIGHBOUR ? 'timestamp-neighbour' : 'timestamp-steps';
    const facts = {app: app.name, line: app.line || 'main'};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v)}`);
    };
    const proxy = app.line === 'stable-3_5_0' ? await L.schemaProxy(app) : null;
    const {page, close} = await launch(app);
    page.setDefaultTimeout(L.T);
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        if (NEIGHBOUR) {
            const file = outFile(`${pre}-17.xml`);
            fact('export 17', await L.exportOne(page, app, 17, file));
            fs.writeFileSync(outFile(`${pre}-17-without-moment.xml`), L.withoutMoment(fs.readFileSync(file, 'utf8')));
            return;
        }
        fact('2-4 set up', await L.setupCrossref(page, app));
        const dois = new DoisPage(page, app.contextPath);
        await dois.goto();
        for (const id of works) await dois.row(id).waitFor({timeout: L.T});
        fact('5 assign, works', (await dois.runBulk('Assign DOIs', works)).status());
        if (app.name === 'ojs') {
            await dois.openTab('Issues');
            await dois.row(ISSUE, 'issue').waitFor({timeout: L.T});
            fact('5 assign, issue', (await dois.runBulk('Assign DOIs', [ISSUE], {type: 'issue', list: 'issues'})).status());
        }
        fact(`6 export ${works[0]}`, await L.exportOne(page, app, works[0], outFile(`${pre}-6.xml`)));
        fact(`7 export ${works[1]}`, await L.exportOne(page, app, works[1], outFile(`${pre}-7.xml`)));
    } finally {
        if (proxy) {
            fact('requests the server sent out', [...new Set(proxy.seen)]);
            proxy.close();
        }
        record(`${pre}-facts`, facts);
        await close();
    }
});
