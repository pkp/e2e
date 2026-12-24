// Issue report docs/issues/pkp-lib-13421-own-doi-refused-as-duplicate.md (pkp/pkp-lib#13421):
// the DOIs page refuses a DOI as already in use when the only work that has it is the one being
// edited. Takes the report's Steps through the screens on PKP's default test dataset (a dataset
// fleet), as `dbarnes`; X is OJS 17, OMP 14, OPS 2.
//   A 1. "DOIs", expand X, "Edit", type 10.1234/lt24e, "Save"
//     2. "Edit", add a space after the DOI, "Save"
//   B 3. the DOIs page in a second tab, expand X
//     4. first tab: "Edit", type 10.1234/lt24e-2, "Save"
//     5. second tab (still showing the old DOI): "Edit", type 10.1234/lt24e-2, "Save"
//   C 6. (page reloaded) "Edit", type 10.1234/LT24E-3, "Save"
//     7. "Edit", type 10.1234/lt24e-3, "Save": refused on MySQL and MariaDB only
//     (when refused, the way round: "Edit", empty the box, "Save", "Edit", type it again, "Save")
// On the MySQL and MariaDB lines there is no dataset: X is a published article of a scratch journal
// the kit builds, the user its manager.
// WALK=neighbour (main, on a dataset fleet or on the MySQL and MariaDB lines; fix in and out):
//   N1 X's DOI typed into work 5's box is still refused
//   N2 X's DOI shared by two major versions ("DOI Versioning" "No", "Create New Version" "Major
//      Revision"), then "Yes"; in "DOIs for all versions" the newer version's box gets a space after
//      the DOI and is saved: one record must hold the DOI, for both versions
//   N4 the same box given the same DOI in capitals, then saved once more with a space: on MySQL and
//      MariaDB one record must still hold it for both versions; PostgreSQL takes it for another DOI
//   N3 the same box given another DOI: the older version keeps the first DOI
// WALK=wayround (MySQL and MariaDB): the DOI in capitals, "Mark DOIs Registered", "Mark DOIs Needs Sync",
//   the DOI in small letters (refused), the box emptied and saved, the DOI typed again: its status
//
// fix.diff is the report's proposal; fix-13421.diff the open pull request's line alone.
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/own-doi-refused-as-duplicate/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 in front of both, the line fleet's feature, PROBE_RUN=r35
// Run (MySQL):  PKP_E2E_LINE=mysql npm run fleet-prep -- --feature <f> --apps ojs --reset, then the
//               run with PKP_E2E_LINE=mysql and `ojs` for `all` (mariadb likewise)
const {forEachApp, launch, signIn, screen, shot, record, idle, sql, tag, serverLog} = require('../../../probe');
const {T, takeNotices, watchDoiAnswers, stored, createVersion} = require('./lib.js');

const MODE = process.env.WALK || 'steps';
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    const {expect} = require('@playwright/test');
    const {DoiSettings, DoisPage, recordNotices} = require('../../../pages/DoisPages.js');
    const run = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
    const facts = {app: app.name, line: app.line || 'main', run: process.env.PROBE_RUN || null, mode: MODE};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${flat(JSON.stringify(v), 1500)}`);
    };
    let X = {ojs: 17, omp: 14, ops: 2}[app.name];
    let user = 'dbarnes';
    let DOI = '10.1234/lt24e';
    let other = 5; // another work without a DOI
    let contextPath = app.contextPath;
    if (!app.dataset) {
        const t = tag('lt24e');
        const ctx = await app.api.createContext({tag: t, users: [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}aut`, roles: ['author']}]});
        contextPath = ctx.path || t;
        DOI = `10.1234/${t}`; // a second run on the same install meets no DOI of the first
        user = `${t}mgr`;
        const s = await app.api.createSubmission({tag: `${t}x`, context: contextPath, submitter: `${t}aut`, title: `Own DOI ${t}`, submitted: true, published: true});
        X = s.submissionId || s.id;
        const o = await app.api.createSubmission({tag: `${t}o`, context: contextPath, submitter: `${t}aut`, title: `Other ${t}`, submitted: true, published: true});
        other = o.submissionId || o.id;
        fact('seeded', {contextPath, X, other});
    }
    const {page, context, close} = await launch(app);
    const log = serverLog(app);
    const from = log.mark();
    try {
        await signIn(page, user);
        /** A tab on the DOIs page, with its own notices and answers. */
        const openTab = async (p) => {
            await recordNotices(p);
            const answers = watchDoiAnswers(p);
            const dois = new DoisPage(p, contextPath);
            await dois.goto();
            return {p, answers, dois};
        };
        /** "Edit", put `value` in the work's own box of row `id`, "Save"; read what follows. */
        const type = async (tab, step, id, value) => {
            const {p, dois, answers} = tab;
            const row = dois.row(id);
            await dois.expand(row, id);
            await dois.startEditing(row);
            const box = dois.doiRows(row).first().locator('input[type="text"]');
            const before = await box.inputValue();
            await box.fill(value);
            await takeNotices(p);
            answers.take();
            const statuses = await dois.saveEditing(row);
            await idle(p);
            await p.waitForTimeout(1200);
            record(`${step}${run}`, await screen(p));
            await shot(p, `${step}${run}`).catch(() => {});
            const out = {work: id, before, typed: value, statuses, answers: answers.take(), notices: await takeNotices(p), boxAfter: await box.inputValue()};
            fact(step, out);
            return out;
        };
        const one = await openTab(page);

        if (MODE === 'steps') {
            await type(one, '1-type', X, DOI);
            await type(one, '2-space', X, `${DOI} `);
            fact('2 stored', stored(sql, app, X, DOI));
            await one.dois.reload();
            const two = await openTab(await context.newPage());
            await two.dois.expand(two.dois.row(X), X);
            await type(one, '4-first-tab', X, `${DOI}-2`);
            await type(two, '5-second-tab', X, `${DOI}-2`);
            fact('5 stored', stored(sql, app, X, DOI));
            await one.dois.reload();
            await type(one, '6-capitals', X, `${DOI.toUpperCase()}-3`);
            const small = await type(one, '7-small-letters', X, `${DOI}-3`);
            if (small.statuses[0] === 400) {
                // the way round: empty the box, save, type the DOI again
                await type(one, '8-emptied', X, '');
                await type(one, '9-typed-again', X, `${DOI}-3`);
            }
            fact('7 stored', stored(sql, app, X, DOI));
        } else if (MODE === 'wayround') {
            const badge = async (step) => {
                await one.dois.goto();
                const row = one.dois.row(X);
                await one.dois.expand(row, X);
                fact(step, {row: flat(await one.dois.doiRows(row).first().innerText()), stored: stored(sql, app, X, DOI)});
            };
            await type(one, 'w1-capitals', X, DOI.toUpperCase());
            for (const label of ['Mark DOIs Registered', 'Mark DOIs Needs Sync']) {
                await one.dois.goto();
                fact(`w2 ${label}`, (await one.dois.runBulk(label, [X])).status());
            }
            await badge('w2 status');
            await type(one, 'w3-small-letters', X, DOI);
            await badge('w3 status');
            await type(one, 'w4-emptied', X, '');
            await type(one, 'w5-typed-again', X, DOI);
            await badge('w5 status');
        } else {
            if (app.line === 'stable-3_5_0') throw new Error('WALK=neighbour runs on main');
            const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
            const settings = new DoiSettings(page, contextPath);
            const versioning = async (word) => {
                await settings.goto('Setup');
                if ((await settings.prefixBox().inputValue()) !== '10.1234') await settings.prefixBox().fill('10.1234');
                await settings.versioningRadio(word).check();
                await settings.save(settings.setup);
            };
            await versioning('No');
            await one.dois.goto();
            await type(one, 'n1-type', X, DOI);
            await type(one, 'n1-other-work', other, DOI);

            const frame = new WorkflowPage(page, contextPath, {labels: {publicationGroup: app.name === 'ops' ? 'Preprint' : 'Publication'}});
            await frame.gotoEditorial(X);
            await frame.expectVersionLoaded().catch(() => {});
            fact('n2 version', await createVersion(page, frame, 'Major Revision'));
            fact('n2 stored before', stored(sql, app, X, DOI));
            await versioning('Yes');
            /** In "DOIs for all versions": "Edit", `value` into the 2.0 box, "Save". */
            const typeInWindow = async (step, value) => {
                await one.dois.goto();
                const row = one.dois.row(X);
                await one.dois.expand(row, X);
                await one.dois.openVersionsWindow(row);
                const blocks = one.dois.versionsWindow().locator('.doiListItem__versionContainer');
                const headings = (await one.dois.versionHeadings().allInnerTexts()).map((h) => flat(h));
                const at = headings.findIndex((h) => /2\.0/.test(h));
                await one.dois.versionsEditButton().last().click();
                const box = blocks.nth(at).locator('tbody tr input[type="text"]').first();
                await expect(box).toBeEditable({timeout: T});
                const before = await box.inputValue();
                await box.fill(value);
                await takeNotices(page);
                one.answers.take();
                const answered = page.waitForResponse((r) => /\/api\/v1\/dois\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
                await one.dois.versionsEditButton().last().click();
                await answered;
                await idle(page);
                await page.waitForTimeout(1200);
                record(`${step}${run}`, await screen(page));
                await shot(page, `${step}${run}`).catch(() => {});
                fact(step, {headings, at, before, typed: value, answers: one.answers.take(), notices: await takeNotices(page), stored: stored(sql, app, X, DOI)});
            };
            await typeInWindow('n2-space', `${DOI} `);
            await typeInWindow('n4-capitals', DOI.toUpperCase());
            await typeInWindow('n4-again', `${DOI.toUpperCase()} `);
            await typeInWindow('n3-changed', `${DOI}-v2`);
        }
        facts.serverLog = log.since(from).slice(0, 20);
    } finally {
        record(`facts-${MODE}${run}-${app.name}`, facts);
        await close();
    }
});
