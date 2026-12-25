// pkp/pkp-lib#12136 on another database (PKP_E2E_LINE=mariadb or mysql): does the order of
// never-ordered articles change there, and does it change between plain reloads? Those lines hold
// no default dataset, so a scratch journal is seeded through the campaign's seeding API (a manager,
// the published issue "Vol. 1 No. 1 (2026)", eight articles published in it, none ever ordered).
// A visitor loads the issue's page 30 times; then the manager unpublishes and publishes three of the
// articles in turn, nothing changed, and the visitor loads it 30 times after each.
//
//   PKP_E2E_LINE=mariadb PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs \
//     shared/playwright/checks/issues/issue-articles-change-order-between-loads/databases.js
const {forEachApp, launch, signIn, record, tag, sql} = require('../../../probe');
const L = require('./lib');

const NAME = 'Vol. 1 No. 1 (2026)';
const KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

forEachApp(async (app0) => {
    const t = tag('lt25h');
    const ctx = await app0.api.createContext({
        tag: t,
        users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}a`, roles: ['author']}],
        issues: [{volume: 1, number: 1, year: 2026, published: true}],
    });
    const app = Object.create(app0, {contextPath: {value: ctx.path}});
    const ids = {};
    for (const k of KEYS) {
        const r = await app0.api.createSubmission({
            tag: `${t}${k}`, context: ctx.path, submitter: `${t}a`, title: `Article ${k} ${t}`,
            published: true, issue: {volume: 1, number: 1, year: 2026},
        });
        ids[k] = r.submissionId;
    }
    const facts = {line: app0.line || 'main', ids, server: sql(app0, 'select version()'), reads: {}};
    const editor = await launch(app0);
    const visitor = await launch(app0);
    const read = async (k) => {
        const r = await L.readIssue(visitor.page, app, `db-${k}`, 30);
        facts.reads[k] = r.orders.map((o) => o.split(' | ').map((x) => (x.match(/Article (\w)/) || [])[1]).join(''));
        record('db-facts', facts);
        console.log(`[fact] ${k}: ${JSON.stringify(facts.reads[k])}`);
    };
    try {
        await read('start');
        await signIn(editor.page, `${t}m`, {contextPath: ctx.path});
        for (const k of ['B', 'D', 'A']) {
            await L.openWorkflow(editor.page, app, ids[k]);
            await L.unpublish(editor.page);
            const p = await L.publish(editor.page, NAME);
            console.log(`[fact] ${k} published again: ${p.publish}`);
            await read(`after-${k}`);
        }
        facts.seq = sql(app0, `select p.submission_id, p.seq from publications p join submissions s on s.current_publication_id=p.publication_id where s.context_id=${ctx.contextId} order by 1`).split('\n');
        record('db-facts', facts);
        console.log(facts.server, facts.seq.join(' '));
    } finally {
        await editor.close();
        await visitor.close();
    }
});
