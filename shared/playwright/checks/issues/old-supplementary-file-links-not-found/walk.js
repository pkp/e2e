// Issue report docs/issues/pkp-lib-8004-old-supplementary-file-links-not-found.md (pkp-lib#8004): a
// link to a supplementary file from a journal's OJS 2 days (article/downloadSuppFile/{article}/{file})
// no longer opens the file.
//
// Takes the report's Steps on PKP's default test dataset (OJS only: the other apps never had the
// address). The one thing no screen makes, the old file ID that the upgrade from OJS 2 stores, is
// written with the report's SQL.
//
// WALK=steps (default)  the steps, signed out: article 17, then article 1, which has a URL Path.
// WALK=nb               addresses the fix must leave alone: no number, 0, a wrong number, another
//                       article's number, an unpublished article, and an article's own galley address.
// WALK=versions         for the fix trial: the old links once newer versions are published. Article 1:
//                       version 1.1 as the dataset holds it. Article 17: a new version whose "PDF" gets
//                       a new file through "Change File" and which gains a remote galley (then
//                       also its old address without a number: U13 OJS16).
// Reset the dataset fleet before each walk.
//   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs \
//     shared/playwright/checks/issues/old-supplementary-file-links-not-found/walk.js
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 … ; with fix.diff applied PROBE_RUN=fix …,
//   WALK=versions PROBE_RUN=fix-versions …, WALK=nb PROBE_RUN=nb-in …; reverted, WALK=nb PROBE_RUN=nb-out …
'use strict';
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, note, idle, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.WALK || 'steps';
const FILES = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ojs', 'playwright', 'fixtures', 'files');

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    if (app.name !== 'ojs') {
        console.log(`[fact] ${app.name}: no article/downloadSuppFile address; skipped`);
        return;
    }
    const facts = {mode: MODE, line: app.line || 'main'};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${k}: ${JSON.stringify(v)}`);
    };
    const log = serverLog(app);
    const journal = `/index.php/${app.contextPath}`;
    const {page, close} = await launch(app);
    const go = async (key, address) => {
        const from = log.mark();
        const out = await L.typed(page, app, address);
        out.serverLog = log.since(from).map((l) => L.flat(l, 400));
        fact(key, out);
        record(`${MODE}-${key}`, await screen(page).catch(() => ({url: page.url()})));
        await shot(page, `${MODE}-${key}`).catch(() => {});
        return out;
    };
    try {
        L.asUpgraded(app, 3, 209); // article 17, "PDF"
        L.asUpgraded(app, 1, 210); // article 1, "PDF" of the published version
        fact('old ids', L.oldIds(app));

        if (MODE === 'steps') {
            // 1
            await page.goto(app.url(`${journal}/en/article/view/17`));
            await idle(page);
            await page.locator('a.obj_galley_link').filter({hasText: 'PDF'}).first().click();
            await idle(page);
            fact('1 galley', {url: L.rel(page.url()), title: await page.title()});
            // 2, 3
            await go('2-article-17', `${journal}/article/downloadSuppFile/17/209`);
            await go('3-article-1', `${journal}/article/downloadSuppFile/1/210`);
        } else if (MODE === 'nb') {
            for (const [key, rest] of Object.entries({
                'no-number': 'downloadSuppFile/17',
                'zero': 'downloadSuppFile/17/0',
                'wrong-number': 'downloadSuppFile/17/999',
                'other-articles-number': 'downloadSuppFile/17/210',
                'unpublished-article': 'downloadSuppFile/5/209',
                'unknown-article': 'downloadSuppFile/999/209',
                'galley-download': 'download/17/3',
                'galley-file-download': 'download/17/3/41',
                'view-file': 'viewFile/17/3',
            })) await go(key, `${journal}/en/article/${rest}`);
        } else {
            const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
            const {GalleyManager} = require('../../../pages/GalleysPages.js');
            const {PublishScreen} = require('../../../../../apps/ojs/playwright/pages/PublishSchedulePages.js');
            const frame = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: 'Publication'}});
            const publish = new PublishScreen(page, app.contextPath);
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            await frame.gotoEditorial(1);
            fact('article 1, 1.1 published', await L.publishLatest(page, frame, publish));
            await frame.gotoEditorial(17);
            const created = await L.createVersion(page, frame, 'Minor Revision');
            fact('article 17, new version', created);
            fact('old ids after the new version', L.oldIds(app));
            const galleys = new GalleyManager(page, frame);
            await galleys.open(17, created.id);
            const wizard = await galleys.openChangeFile('PDF');
            await galleys.listReloadedAfter(() => wizard.uploadOne({file: path.join(FILES, 'replacement.pdf'), name: 'replacement.pdf'}));
            fact('old ids after "Change File"', L.oldIds(app));
            const win = await galleys.openCreate();
            await win.type(win.labelBox(), 'Data lt30d');
            await win.setRemote(true);
            await win.type(win.remoteUrlBox(), 'https://example.org/lt30d');
            await win.save();
            await frame.gotoEditorial(17);
            fact('article 17, new version published', await L.publishLatest(page, frame, publish));
            await signOut(page);
            await go('article-1-new-version', `${journal}/article/downloadSuppFile/1/210`);
            await go('article-17-new-version', `${journal}/article/downloadSuppFile/17/209`);
            await go('article-17-no-number', `${journal}/article/downloadSuppFile/17`);
        }
    } catch (e) {
        fact('error', String(e.stack || e.message).slice(0, 1200));
        note(`${app.name} ${MODE}: ${facts.error.split('\n')[0]}`);
        record(`${MODE}-error`, await screen(page).catch(() => ({url: page.url()})));
        await shot(page, `${MODE}-error`).catch(() => {});
    } finally {
        record(`${MODE}-facts`, facts);
        await close();
    }
});
