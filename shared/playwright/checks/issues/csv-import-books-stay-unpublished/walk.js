// Walk of docs/issues/pkp-lib-10116-csv-import-books-stay-unpublished.md on PKP's default test dataset (OMP; OJS and
// OPS ship no such plugin): import the Steps' file from the command line, open the book as a reader, then as dbarnes.
// On main the tool stops at the first author until the fault of pkp-e2e#279 is fixed; the script then records the
// tool's error and what the reader side shows, and stops.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js omp shared/playwright/checks/issues/csv-import-books-stay-unpublished/walk.js
//   MODE=neighbour   instead of the steps, what a fix must leave alone: rows naming an unknown press or language are
//                    skipped, every other book keeps its state, dataset book 4 (unpublished) stays closed to readers,
//                    the imported authors get no mail. It also reads the press's
//                    home page, feeds, OAI-PMH list, sitemap and search before and after the import.
//   MODE=rows        three good rows, then one whose PDF is missing (the tool stops there): what each row stores, and
//                    which of the four the "Catalog" lists.
const {forEachApp, launch, signIn, record} = require('../../../probe');
const L = require('./lib');

async function steps(app, f) {
    f.before = L.versions(app);
    f.s1 = L.runImport(app, L.writeCsv('lt29f.csv', [L.row()]), 'admin');                       // 1
    f.stored = {newest: L.versions(app).filter((v) => !f.before.includes(v)), ...L.newestFacts(app)};

    const reader = await launch(app);
    try {
        f.s2s3 = await L.catalogThenBook(app, reader.page, 'reader');                            // 2, 3
        f.others = await L.otherReaderSurfaces(app, reader.page);                          // 4 (feedRss2)
    } finally {
        await reader.close();
    }
    if (f.s1.exit !== 0) return;

    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes');                                                           // 5, 6
        await L.openDashboard(app, page);
        f.s4 = {views: await L.views(page), published: await L.openView(page, 'Published')};
        f.s4.found = await L.search(page, L.TITLE);
        await L.snap(page, 'dashboard');
        f.s4.workflow = await L.openWorkflow(page);
        await L.snap(page, 'workflow');
        f.wayRound = await L.publishByHand(page);
        await L.snap(page, 'after-publish');
    } finally {
        await close();
    }
    const again = await launch(app);
    try {
        f.readerAfterPublish = await L.catalogThenBook(app, again.page, 'reader-after');
    } finally {
        await again.close();
    }
}

async function neighbour(app, f) {
    const since = new Date();
    f.before = L.versions(app);
    const {page, close} = await launch(app);
    f.listsBefore = await L.otherReaderSurfaces(app, page);
    f.run = L.runImport(app, L.writeCsv('lt29f-neighbour.csv', [
        L.row({title: 'Monograph lt29f no press', press: 'nosuchpress'}),
        L.row({title: 'Monograph lt29f no language', locale: 'xx'}),
        L.row(),
    ]), 'admin');
    const after = L.versions(app);
    f.added = after.filter((v) => !f.before.includes(v));
    f.changedOrGone = f.before.filter((v) => !after.includes(v));
    try {
        f.listsAfter = await L.otherReaderSurfaces(app, page);
        for (const id of [4, 5]) {
            const o = await L.open(app, page, `en/catalog/book/${id}`);
            f[`book${id}`] = {status: o.status, title: o.title};
        }
        const mail = await page.request.get(`${app.mailpitUrl}/api/v1/search?query=${encodeURIComponent('to:author@pkp.sfu.ca')}&limit=20`);
        f.mailToAuthor = ((await mail.json()).messages || []).filter((m) => new Date(m.Created) >= since).map((m) => m.Subject);
    } finally {
        await close();
    }
}

async function rows(app, f) {
    f.before = L.versions(app);
    f.run = L.runImport(app, L.writeCsv('lt29f-rows.csv', [
        ...['one', 'two', 'three'].map((n) => L.row({title: `Monograph lt29f ${n}`})),
        L.row({title: 'Monograph lt29f without PDF', pdf: 'cypress/fixtures/lt29f-missing.pdf'}),
    ]), 'admin');
    f.added = L.versions(app).filter((v) => !f.before.includes(v));
    const {page, close} = await launch(app);
    try {
        await L.open(app, page, 'en/catalog');
        f.catalogTitles = await page.getByRole('link', {name: /Monograph lt29f/}).allInnerTexts();
        f.books = {};
        for (const id of [19, 20, 21, 22]) f.books[id] = (await L.open(app, page, `en/catalog/book/${id}`)).status;
    } finally {
        await close();
    }
}

forEachApp(async (app) => {
    const mode = process.env.MODE || 'walk';
    const f = {app: app.name, line: app.line || 'main', mode};
    if (app.name !== 'omp') return;
    try {
        await ({walk: steps, neighbour, rows}[mode])(app, f);
    } catch (e) {
        f.error = L.flat(e.stack, 900);
    } finally {
        record(mode, f);
        console.log(`[${mode}] ${app.name}`, JSON.stringify(f, null, 1));
    }
});
