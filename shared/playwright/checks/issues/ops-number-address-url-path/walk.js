// Issue report docs/issues/U13-OPS2-OPS3-ops-number-address-url-path.md (U13 OPS2, OPS3; U20 OPS1):
// once a preprint (or its galley) has a URL Path, an address that uses the
// ID loses its galley or version part, and a galley's ID answers
// "404 Not Found". On PKP's default test dataset, by PART:
//   steps (default)  the report's Steps. OPS: dbarnes sets URL Path
//     "u13ir2-path" on submission 3's current version ("Preprint entry"),
//     URL Path "u13ir2-pdf" on its "PDF" galley, adds an "HTML" galley;
//     then, signed out, steps 6 to 11, the PDF reader's own "Download"
//     (control), and the neighbours a fix must leave as they are (another
//     preprint's galley ID, an unknown galley, a preprint with no URL Path).
//     OJS (control, nothing created): submission 1 already has the URL Path
//     "mwandenga-signalling-theory"; its ID address with the galley ID.
//     OMP has no forwarding from ID to URL Path (CatalogBookHandler).
//   ids    after steps, OPS: submission 6 gets a URL Path and versions whose
//     IDs equal the ID of an older version's galley, of the current
//     version's galley, and of none; each older version's ID address.
//   older  after ids, OPS: a third version of submission 3 posted; the "HTML"
//     link on the older version's page and on the current one's; "URL Path"
//     cleared (the way round; the galley keeps its own) and put back; an
//     "HTML" galley on submission 5, which has no URL Path; the "PDF" link
//     with the PDF viewer plugin off; submission 5 given a URL Path and
//     cleared of it, and the address shared meanwhile.
//   read   after any of them, OPS: every address once more, and the files'
//     addresses a search engine is handed; changes nothing, so it runs on
//     one state with a fix in and out.
// Reset the dataset fleet before "steps"; the other parts go on from it.
// Run: PART=steps PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/ops-number-address-url-path/walk.js
const path = require('path');
const {expect} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, record, idle, note} = require('../../../probe');
const {T, flat, follow, announced, stored, nextGalley, setUrlPath, createVersion, postVersion, openEntry} = require('./lib.js');

const PART = process.env.PART || 'steps';
const IDS_PATH = 'u13ir2-ids';
const PREPRINT_PATH = 'u13ir2-path';
const GALLEY_PATH = 'u13ir2-pdf';
const FILES = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ops', 'playwright', 'fixtures', 'files');
const HTML_FILE = path.join(FILES, 'preprint.html');

/** Follow one typed address (or click) and say where it ended and what it showed. */
async function visit(page, app, label, action, {download = false} = {}) {
    const chain = [];
    const onResponse = (r) => {
        if (r.request().resourceType() === 'document' || r.request().isNavigationRequest()) {
            chain.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`);
        }
    };
    page.on('response', onResponse);
    const dl = download ? page.waitForEvent('download', {timeout: 15_000}).catch(() => null) : null;
    let error = null;
    try {
        await action();
    } catch (e) {
        error = flat(e.message, 200);
    }
    const file = dl ? await dl : null;
    await idle(page).catch(() => {});
    page.off('response', onResponse);
    const s = await screen(page);
    record(label, s);
    const body = flat(s.text.main || s.text.body || '', 2000) || '';
    const out = {
        url: page.url().replace(/^https?:\/\/[^/]+/, ''),
        chain,
        title: await page.title(),
        notFound: /404 Not Found/.test(body) || /not found/i.test(await page.title()),
        pdfReader: (await page.locator('#pdfCanvasContainer').count()) > 0,
        preprintPage: (await page.locator('.obj_article_details, .obj_preprint_details').count()) > 0,
        outdatedNotice: /This is an outdated version/.test(body),
        download: file ? file.suggestedFilename() : null,
        error,
    };
    console.log(`[fact] ${app.name} ${label}: ${JSON.stringify(out)}`);
    return out;
}

async function walk(app) {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    const ctx = app.contextPath;
    const facts = {app: app.name, line: app.line || 'main'};

    if (app.name === 'omp') {
        note('OMP skipped, no forwarding from ID to URL Path (CatalogBookHandler::initialize)');
        return;
    }

    if (app.name === 'ojs' && PART !== 'steps') return;
    if (app.name === 'ojs') {
        // Control: the journal keeps the galley part.
        const {page, close} = await launch(app);
        try {
            facts.ojsNumberGalley = await visit(page, app, 'ojs-control-number-galley', () =>
                page.goto(app.url(`/index.php/${ctx}/article/view/1/1`)));
            facts.ojsNumber = await visit(page, app, 'ojs-control-number', () =>
                page.goto(app.url(`/index.php/${ctx}/article/view/1`)));
        } finally {
            await close();
        }
        record('facts', facts);
        return;
    }

    // ----- OPS -----
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const {GalleyManager} = require('../../../pages/GalleysPages.js');
    if (PART !== 'steps') return parts[PART](app, ctx);

    // Before any URL Path: the address the PDF reader's "Download" has, as an index may hold it.
    const before = await launch(app);
    let keptDownload;
    try {
        await before.page.goto(app.url(`/index.php/${ctx}/en/preprint/view/3/4`));
        keptDownload = await before.page.locator('a.download').first().getAttribute('href');
        facts.keptDownloadBefore = await follow(keptDownload);
        // A fault of its own, met without any URL Path: an older version's galley at its download address.
        const older = await announced(app, ctx, '3/version/3');
        facts.olderPdfTag = {pdf: older.pdf, view: await follow(app.url(`/index.php/${ctx}/en/preprint/view/3/3`)), download: await follow(app.url(`/index.php/${ctx}/en/preprint/download/3/3`))};
        console.log(`[fact] ops older version's PDF, no URL Path: ${JSON.stringify(facts.olderPdfTag)}`);
    } finally {
        await before.close();
    }

    const {page, close} = await launch(app);
    try {
        // 1-2. dbarnes opens submission 3's workflow by its address.
        await signIn(page, 'dbarnes');
        const frame = new WorkflowPage(page, ctx, {labels: {publicationGroup: 'Preprint'}});
        await frame.gotoEditorial(3);
        await frame.expectVersionLoaded().catch(() => {});
        const dialog = page.getByRole('dialog').first();

        // 3. "Preprint entry": URL Path, Save.
        await dialog.getByRole('link', {name: 'Preprint entry', exact: true}).click();
        const box = page.locator('#issueEntry-urlPath-control');
        await expect(box).toBeVisible({timeout: T});
        await box.fill(PREPRINT_PATH);
        const saved = page.waitForResponse((r) => /\/api\/v1\/submissions\/3\/publications\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await box.locator('xpath=ancestor::form').getByRole('button', {name: 'Save', exact: true}).click();
        const saveRes = await saved;
        await idle(page);
        facts.urlPathSave = {status: saveRes.status(), url: saveRes.url().replace(/^https?:\/\/[^/]+/, '')};
        record('step3-preprint-entry-saved', await screen(page));

        // 4. "Galleys": "PDF" › Edit › URL Path, Save.
        await dialog.getByRole('link', {name: 'Galleys', exact: true}).click();
        const galleys = new GalleyManager(page, frame);
        await galleys.expectLoaded();
        let win = await galleys.openEdit('PDF');
        await win.type(win.urlPathBox(), GALLEY_PATH);
        const gSave = await win.save();
        facts.galleyPathSave = gSave.status();

        // 5. "Add galley": HTML.
        await galleys.addGalley({label: 'HTML', component: 'Preprint Text', file: HTML_FILE, name: 'preprint.html'});
        await galleys.expectLabels(['PDF', 'HTML']);
        record('step5-galleys', await screen(page));
        await signOut(page);
    } finally {
        await close();
    }

    // 6-10, signed out.
    const reader = await launch(app);
    const r = reader.page;
    try {
        facts.s6Number = await visit(r, app, 's6-number-address', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/3`)));
        const links = await r.locator('a.obj_galley_link, a.obj_galley_link_supplementary').evaluateAll((as) => as.map((a) => ({text: a.textContent.trim(), href: a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')})));
        facts.s6GalleyLinks = links;
        console.log(`[fact] ops galley links: ${JSON.stringify(links)}`);
        facts.s7Html = await visit(r, app, 's7-html-link', () => r.locator('a.obj_galley_link', {hasText: 'HTML'}).first().click(), {download: true});
        facts.s8Version = await visit(r, app, 's8-version-number-address', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/3/version/3`)));
        facts.s9GalleyNumber = await visit(r, app, 's9-galley-number-address', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/3/4`)));
        facts.s10GalleyNumberUnderPath = await visit(r, app, 's10-galley-number-under-path', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/${PREPRINT_PATH}/4`)));
        facts.s11CurrentVersion = await visit(r, app, 's11-current-version-number-address', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/3/version/4`)));
        // Controls on the same page: the "PDF" link (its URL Path) opens the reader.
        facts.controlPdfLink = await visit(r, app, 'control-pdf-path', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/${PREPRINT_PATH}/${GALLEY_PATH}`)));
        // The PDF reader's own "Download" (its address carries the URL Paths).
        const dlLink = r.locator('a.download').first();
        const dlHref = (await dlLink.getAttribute('href')).replace(/^https?:\/\/[^/]+/, '');
        facts.readerDownload = {href: dlHref, ...(await visit(r, app, 'control-reader-download', () => dlLink.click(), {download: true}))};

        // Neighbours a fix must leave as they are.
        facts.nAnotherPreprintsGalley = await visit(r, app, 'n1-other-preprints-galley', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/${PREPRINT_PATH}/2`)));
        facts.nNoSuchGalley = await visit(r, app, 'n2-no-such-galley', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/3/nosuchgalley`)));
        facts.nNoUrlPath = await visit(r, app, 'n3-no-url-path', () => r.goto(app.url(`/index.php/${ctx}/preprint/view/2/2`)));
        // What a search engine is handed for this preprint, and the download address kept from before.
        facts.announced = await handed(app, ctx, PREPRINT_PATH);
        facts.keptDownloadAfter = await follow(keptDownload);
        console.log(`[fact] ops announced: ${JSON.stringify(facts.announced)}\n[fact] ops kept download: ${JSON.stringify(facts.keptDownloadAfter)}`);
    } finally {
        await reader.close();
    }
    record('facts', facts);
}

/** The file tags and the sitemap's entries of a preprint, each address followed without a tab. */
async function handed(app, ctx, urlPath) {
    const a = await announced(app, ctx, urlPath);
    const out = {...a, followed: {}};
    for (const u of new Set([...a.html, ...a.pdf, ...a.sitemap])) out.followed[u.replace(/^https?:\/\/[^/]+/, '')] = await follow(u);
    return out;
}

const workflow = (page, ctx) => {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const {GalleyManager} = require('../../../pages/GalleysPages.js');
    const frame = new WorkflowPage(page, ctx, {labels: {publicationGroup: 'Preprint'}});
    return {frame, galleys: new GalleyManager(page, frame)};
};
const galleysPage = async (page, app, {frame, galleys}, sid, pub) => {
    await openEntry(page, app, frame, sid, pub, 'Galleys');
    await galleys.expectLoaded();
};
/** Press a galley link of a preprint's page. */
const pressGalley = async (r, app, label, address, galley) => {
    await r.goto(app.url(address));
    return visit(r, app, label, () => r.locator('a.obj_galley_link, a.obj_galley_link_supplementary', {hasText: galley}).first().click(), {download: true});
};

const parts = {
    async ids(app, ctx) {
        const facts = {app: app.name, line: app.line || 'main'};
        const e = await launch(app);
        try {
            const w = workflow(e.page, ctx);
            await signIn(e.page, 'dbarnes');
            // The next versions hold no galley, until an older one's ID is the next galley's.
            let pub = await createVersion(e.page, app, w.frame, 6, 7);
            await galleysPage(e.page, app, w, 6, pub);
            await w.galleys.openDelete('PDF');
            await w.galleys.confirmDelete();
            facts.urlPathSave = await setUrlPath(e.page, app, w.frame, 6, pub, IDS_PATH);
            if (facts.urlPathSave !== 200) throw new Error(`"URL Path" refused: ${facts.urlPathSave}`);
            facts.posts = [await postVersion(e.page, app, w.frame, 6, pub)];
            for (let i = 0; i < 6; i++) {
                pub = await createVersion(e.page, app, w.frame, 6, pub);
                const next = nextGalley(app);
                const reached = next < pub && stored(app, 6).some((v) => v.pub === next);
                if (reached) {
                    await galleysPage(e.page, app, w, 6, pub);
                    await w.galleys.addGalley({label: 'PDF', component: 'Preprint Text', file: path.join(FILES, 'preprint.pdf'), name: 'preprint.pdf'});
                }
                facts.posts.push(await postVersion(e.page, app, w.frame, 6, pub));
                if (reached) break;
            }
            await signOut(e.page);
        } finally {
            await e.close();
        }
        facts.stored = stored(app, 6);
        console.log(`[fact] ops ids stored: ${JSON.stringify(facts)}`);
        record('facts-ids', facts);
        await parts.read(app, ctx);
    },

    async older(app, ctx) {
        const facts = {app: app.name, line: app.line || 'main'};
        const e = await launch(app);
        // The reader: a second, signed-out session in the same browser.
        const reader = await e.page.context().browser().newContext({viewport: {width: 1280, height: 900}});
        reader.setDefaultNavigationTimeout(90_000);
        const g = {page: await reader.newPage()};
        const base = `/index.php/${ctx}/en/preprint/view`;
        try {
            const w = workflow(e.page, ctx);
            await signIn(e.page, 'dbarnes');
            const pub = await createVersion(e.page, app, w.frame, 3, 4);
            facts.post = await postVersion(e.page, app, w.frame, 3, pub);
            facts.stored = stored(app, 3);
            facts.olderHtml = await pressGalley(g.page, app, 'older-html', `${base}/${PREPRINT_PATH}/version/4`, 'HTML');
            facts.currentHtml = await pressGalley(g.page, app, 'older-current-html', `${base}/${PREPRINT_PATH}`, 'HTML');
            // The way round: "URL Path" cleared, then put back.
            facts.cleared = {save: await setUrlPath(e.page, app, w.frame, 3, pub, '')};
            facts.cleared.html = await pressGalley(g.page, app, 'cleared-html', `${base}/3`, 'HTML');
            facts.cleared.version = await visit(g.page, app, 'cleared-version', () => g.page.goto(app.url(`${base}/3/version/3`)));
            const pdf = stored(app, 3).pop().galleys.find((y) => y.label === 'PDF').id;
            facts.cleared.galley = await visit(g.page, app, 'cleared-galley', () => g.page.goto(app.url(`${base}/3/${pdf}`)));
            facts.cleared.oldPath = await visit(g.page, app, 'cleared-old-path', () => g.page.goto(app.url(`${base}/${PREPRINT_PATH}`)));
            facts.cleared.back = await setUrlPath(e.page, app, w.frame, 3, pub, PREPRINT_PATH);
            // A preprint with no URL Path.
            await galleysPage(e.page, app, w, 5, 6);
            await w.galleys.addGalley({label: 'HTML', component: 'Preprint Text', file: HTML_FILE, name: 'preprint.html'});
            facts.noPathHtml = await pressGalley(g.page, app, 'no-path-html', `${base}/5`, 'HTML');
            // The "PDF.JS PDF Viewer" plugin off.
            const {CitationStyleSettings} = require('../../../pages/ArticleLandingPages.js');
            const plugins = new CitationStyleSettings(e.page, ctx);
            plugins.pluginId = 'pdfjsviewerplugin';
            await plugins.openPlugins();
            await plugins.setEnabled(false);
            facts.viewerOff = {pdf: await pressGalley(g.page, app, 'viewer-off-pdf', `${base}/${PREPRINT_PATH}`, 'PDF')};
            facts.viewerOff.noPath = await pressGalley(g.page, app, 'viewer-off-no-path-pdf', `${base}/5`, 'PDF');
            await plugins.setEnabled(true);
            // What clearing "URL Path" does to a link shared with it, when no other version holds it.
            facts.onlyVersion = {set: await setUrlPath(e.page, app, w.frame, 5, 6, 'u13ir2-five')};
            facts.onlyVersion.withPath = await visit(g.page, app, 'only-version-path', () => g.page.goto(app.url(`${base}/u13ir2-five`)));
            facts.onlyVersion.versionById = await visit(g.page, app, 'only-version-by-id', () => g.page.goto(app.url(`${base}/5/version/6`)));
            facts.onlyVersion.clear = await setUrlPath(e.page, app, w.frame, 5, 6, '');
            facts.onlyVersion.oldPath = await visit(g.page, app, 'only-version-old-path', () => g.page.goto(app.url(`${base}/u13ir2-five`)));
            await signOut(e.page);
        } finally {
            record('facts-older', facts);
            await reader.close();
            await e.close();
        }
        await parts.read(app, ctx);
    },

    /** Every address of submissions 3, 5 and 6 as the parts left them; changes nothing. */
    async read(app, ctx) {
        const facts = {app: app.name, line: app.line || 'main', visits: {}};
        const {page: r, close} = await launch(app);
        const base = `/index.php/${ctx}/preprint/view`;
        const go = async (label, address) => {
            facts.visits[label] = await visit(r, app, `read ${label}`.replace(/[^a-z0-9]+/gi, '-'), () => r.goto(app.url(address)).catch((x) => {
                if (!/Download is starting|ERR_ABORTED/.test(x.message)) throw x;
            }), {download: false});
        };
        try {
            for (const sid of [6, 3]) {
                const versions = stored(app, sid).filter((v) => v.status === 3);
                facts[`stored${sid}`] = versions;
                const current = versions[versions.length - 1];
                const urlPath = current.path;
                if (!urlPath) continue; // the part that sets it did not run
                for (const v of versions) {
                    await go(`${sid}: version ${v.pub} by ID`, `${base}/${sid}/version/${v.pub}`);
                    for (const y of v.galleys.filter((x) => x.label === 'PDF')) {
                        const whose = v === current ? 'current' : `version ${v.pub}'s`;
                        await go(`${sid}: ${whose} PDF, IDs`, `${base}/${sid}/${y.id}`);
                        await go(`${sid}: ${whose} PDF, URL Path then ID`, `${base}/${urlPath}/${y.id}`);
                        await go(`${sid}: ${whose} PDF, version address then ID`, `${base}/${urlPath}/version/${v.pub}/${y.id}`);
                        facts.visits[`${sid}: ${whose} PDF, download address by IDs`] = await follow(app.url(`/index.php/${ctx}/en/preprint/download/${sid}/${y.id}`));
                    }
                    for (const y of v.galleys.filter((x) => x.label === 'HTML')) {
                        facts.visits[`${sid}: version ${v.pub}'s HTML link`] = await pressGalley(r, app, `read-${sid}-${v.pub}-html`, v === current ? `${base}/${urlPath}` : `${base}/${urlPath}/version/${v.pub}`, 'HTML');
                    }
                }
                facts[`handed${sid}`] = await handed(app, ctx, urlPath);
                console.log(`[fact] ops handed ${sid}: ${JSON.stringify(facts[`handed${sid}`])}`);
            }
            if (stored(app, 5).some((v) => v.galleys.some((y) => y.label === 'HTML'))) {
                facts.visits['5 (no URL Path): HTML link'] = await pressGalley(r, app, 'read-5-html', `${base}/5`, 'HTML');
            }
            await go('5 (no URL Path): version by ID', `${base}/5/version/6`);
            await go('5 (no URL Path): PDF, IDs', `${base}/5/6`);
            await go("3: another preprint's galley ID", `${base}/${PREPRINT_PATH}/6`);
            await go("3: version 3's address, then version 4's PDF ID", `${base}/${PREPRINT_PATH}/version/3/4`);
            await go('3: no such galley', `${base}/${PREPRINT_PATH}/nosuchgalley`);
        } finally {
            record('facts-read', facts);
            await close();
        }
    },
};

forEachApp(walk);
