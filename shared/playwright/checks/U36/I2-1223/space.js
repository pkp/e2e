// PART=space of check.js: what the browser saves a file as, for a name with a space and, as the other end,
// one without and one with other characters. OJS and OMP: the workflow's list (manager, assigned section editor,
// author), "More Information" › "History", "Download All Files", the reviewer's "Review Files" (an open review:
// the file's own name; an anonymous one: the neutral name), a decision email's attachment. All three apps: the
// reader's download of a published galley (a press: a publication format's file). The galley's and format's file
// is seeded as the fixture and its name set by SQL to what step 2's name box would store.
const {launch, signIn, idle, tag, sql, loc} = require('../../../probe');
const L = require('./lib.js');

const PLAIN = 'Plainfigure.pdf', SPACE = 'Figure renamed.pdf', OTHER = 'Été 1+2 (a) & b.pdf';

module.exports = async function space(app) {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const R = L.recorder(app, 'space');
    const F = require('../../../pages/SubmissionFilesPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const t = tag('i23i2sp');
    const u = {mgr: `mgr${t}`, se: `se${t}`, au: `au${t}`, rv: `rv${t}`, ro: `ro${t}`};
    const users = [
        {username: u.mgr, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'},
        {username: u.se, roles: ['sectionEditor'], givenName: 'Sena', familyName: 'Sectioned'},
        {username: u.au, roles: ['author'], givenName: 'Aura', familyName: 'Author'},
        ...(isOPS ? [] : [{username: u.rv, roles: ['externalReviewer'], givenName: 'Rhea', familyName: 'Anonymous'}]),
    ];
    const ctx = await app.api.createContext({tag: t, context: {name: `I2 space ${t}`}, users});
    const {page, close} = await launch(app);
    const rename = (submissionId, name) => sql(app, `update submission_file_settings set setting_value = '${name}' where setting_name = 'name' and submission_file_id in (select submission_file_id from submission_files where submission_id = ${Number(submissionId)})`);
    const bare = ({download, ...rest}) => rest;
    try {
        // ---- the reader's download
        const pub = await app.api.createSubmission({
            tag: `${t}p`, context: ctx.path, submitter: u.au, submitted: true, published: true, title: `I2 reader ${t}`,
            decisions: isOPS ? [] : ['skipExternalReview', 'sendToProduction'],
            ...(isOMP ? {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]} : {galleys: [{label: 'PDF', locale: 'en', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]}),
        });
        rename(pub.submissionId, SPACE);
        const landing = isOMP ? `catalog/book/${pub.submissionId}` : `${isOPS ? 'preprint' : 'article'}/view/${pub.submissionId}`;
        await R.step('reader', async () => {
            await page.goto(app.url(`/index.php/${ctx.path}/${landing}`));
            await idle(page);
            const a = await R.snap(page, 'reader-landing');
            const link = page.locator('a.obj_galley_link, a.cmp_download_link').first();
            await loc(page, 'landing page: the galley or format link', link);
            const label = L.flat(await link.innerText());
            await link.click();
            await page.waitForLoadState('load').catch(() => {});
            await idle(page);
            const b = await R.snap(page, 'reader-viewer');
            const dl = page.locator('a.download').first();
            await loc(page, "the PDF viewer page's Download link", dl);
            return {landing: a.file, viewer: b.file, label, viewerUrl: page.url(), ...bare(await L.pressDownload(page, () => dl.click()))};
        });
        // ---- the "Galleys" page of the workflow (a journal, a preprint server)
        if (!isOMP) await R.step('galleys page', async () => {
            const {GalleyManager} = require('../../../pages/GalleysPages.js');
            await signIn(page, u.mgr);
            const gm = new GalleyManager(page, new WorkflowPage(page, ctx.path, {appContext: app.appContext, labels: isOPS ? {publicationGroup: 'Preprint'} : {}}));
            await gm.open(pub.submissionId, pub.publicationId);
            const s = await R.snap(page, 'galleys-page');
            const link = gm.table().locator('tbody a').first();
            return {snap: s.file, link: L.flat(await link.innerText()), ...bare(await L.pressDownload(page, () => link.click()))};
        });
        if (isOPS) return; // a preprint server has no workflow file list (U36 scenario 11): the reader's download is its control

        // ---- the workflow's list
        const sub = await app.api.createSubmission({tag: `${t}s`, context: ctx.path, submitter: u.au, submitted: true, title: `I2 list ${t}`, participants: [{username: u.se, role: 'sectionEditor'}]});
        const frame = new WorkflowPage(page, ctx.path, {appContext: app.appContext});
        const list = new F.FileList(page, frame, 'Submission Files');
        const mainGenre = isOMP ? 'Book Manuscript' : 'Article Text';
        await signIn(page, u.mgr);
        await R.step('upload', async () => {
            await frame.gotoEditorial(sub.submissionId);
            for (const name of [PLAIN, SPACE, OTHER]) {
                await list.uploadButton().click();
                const wiz = new F.UploadWizard(page, 'Upload Submission File');
                await wiz.expectOpen();
                await wiz.uploadOne({component: mainGenre, file: L.pdf(app, name), name});
                await frame.gotoEditorial(sub.submissionId);
            }
            await list.expectNames([PLAIN, SPACE, OTHER]);
            return {names: await list.names(), snap: (await R.snap(page, 'list-manager')).file};
        });
        const names3 = async (who, author) => R.step(`list ${who}`, async () => {
            await (author ? frame.gotoAuthor(sub.submissionId) : frame.gotoEditorial(sub.submissionId));
            await list.rows().first().waitFor({timeout: L.T});
            await idle(page);
            const s = await R.snap(page, `list-${who}`);
            const out = {snap: s.file};
            for (const name of await list.names()) out[name] = bare(await L.pressDownload(page, () => list.nameLink(list.row(name)).click()));
            return out;
        });
        await names3('manager');
        await R.step('download all', async () => {
            const got = await list.downloadAll();
            return {savedAs: got.download.suggestedFilename(), entries: await F.zipEntryNames(got.download)};
        });
        await R.step('more information, history', async () => {
            await list.choose(list.row(SPACE), 'More Information');
            const ic = new F.InformationCenter(page, SPACE);
            await ic.expectOpen();
            await ic.selectTab('History').catch(() => {});
            await ic.expectHistoryLoaded().catch(() => {});
            await idle(page);
            const s = await R.snap(page, 'history');
            const row = ic.historyRows().filter({hasText: 'was uploaded for submission'}).first();
            await row.locator('a.show_extras').click();
            const link = page.locator('tr.gridRow').filter({hasText: 'was uploaded for submission'}).first().locator('xpath=following-sibling::tr[1]').getByRole('link', {name: /Download/});
            await link.waitFor({timeout: L.T});
            return {snap: s.file, link: L.flat(await link.innerText()), ...bare(await L.pressDownload(page, () => link.click()))};
        });
        // ---- a decision email's attachment
        await R.step('decision email attachment', async () => {
            await frame.gotoEditorial(sub.submissionId);
            await page.getByRole('button', {name: 'Decline Submission', exact: true}).first().click();
            const D = require(`../../../../../apps/${app.name}/playwright/pages/DecisionWizardPages.js`);
            const composer = Object.values(D).find((C) => typeof C === 'function' && C.prototype && C.prototype.openAttachWindow);
            const c = new composer(page);
            await page.locator('.tox-tbtn:visible').filter({hasText: /^Attach Files$/}).waitFor({timeout: L.T});
            await idle(page);
            await L.sleep(1500);
            await c.openAttachWindow();
            const sources = await c.attachSourceLabels();
            const win = await c.openAttachSource('Attach Submission Files', 'Submission Files');
            await c.attachSelected(win, SPACE, SPACE);
            const s = await R.snap(page, 'decision-attached');
            const since = new Date();
            await page.getByRole('button', {name: /^(Record Decision|Continue)$/}).last().click();
            const m = await app.mail.find({to: `${u.au}@mail.test`, since, timeoutMs: L.T});
            const full = await app.mail.fullMessage(m.ID);
            return {snap: s.file, sources, subject: full.Subject, attachments: (full.Attachments || []).map((a) => a.FileName)};
        });
        await signIn(page, u.se);
        await names3('sectionEditor');
        await signIn(page, u.au);
        await names3('author', true);

        // ---- the submission wizard's "Files" panel, as the author
        await R.step('wizard files panel', async () => {
            const d = await app.api.createSubmission({tag: `${t}d`, context: ctx.path, submitter: u.au, submitted: false, title: `I2 draft ${t}`, files: [{file: 'article.pdf'}]});
            rename(d.submissionId, SPACE);
            await page.goto(app.url(`/index.php/${ctx.path}/submission?id=${d.submissionId}`));
            const link = page.getByRole('link', {name: SPACE}).first();
            await link.waitFor({timeout: L.T});
            await idle(page);
            const s = await R.snap(page, 'wizard-panel');
            return {snap: s.file, ...bare(await L.pressDownload(page, () => link.click()))};
        });

        // ---- the reviewer's list, per review type (the context's default, set at the seed)
        const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
        for (const [mode, defaultReviewMode] of [['anonymous', 'doubleAnonymous'], ['open', 'open']]) {
            await R.step(`reviewer ${mode}`, async () => {
                const tt = tag(`i23i2${mode[0]}`);
                const c2 = await app.api.createContext({tag: tt, context: {name: `I2 ${mode} ${tt}`}, review: {defaultReviewMode}, users: [
                    {username: `au${tt}`, roles: ['author']}, {username: `rv${tt}`, roles: ['externalReviewer']}]});
                const s2 = await app.api.createSubmission({tag: `${tt}r`, context: c2.path, submitter: `au${tt}`, submitted: true, title: `I2 review ${tt}`,
                    decisions: ['sendExternalReview'], reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: `rv${tt}`, status: 'accepted'}]}]});
                rename(s2.submissionId, SPACE);
                await signIn(page, `rv${tt}`);
                const w = new ReviewWizardPage(page, c2.path);
                await w.goto(s2.submissionId);
                await w.expectReviewFilesSettled(1);
                await idle(page);
                const s = await R.snap(page, `reviewer-${mode}`);
                const link = w.reviewFilesGrid(1).locator('a[href*="download-file"]').first();
                return {snap: s.file, listed: L.flat(await link.innerText()), grid: L.flat(await w.reviewFilesGrid(1).innerText()), ...bare(await L.pressDownload(page, () => link.click()))};
            });
        }
    } finally {
        R.save();
        await close();
    }
};
