// pkp/pkp-lib#2974 (docs/issues/pkp-lib-2974-upload-wizard-close-keeps-file.md): the upload wizard's
// header "Close" keeps the uploaded file, where its "Cancel" takes the upload back. Walked through the
// screens on PKP's default test dataset (a dataset fleet), context `publicknowledge`.
//
// MODE=walk (default), the report's Steps; PART=list,galley,reviewer narrows:
//   list (OJS submission 4, OMP submission 3), dbarnes, "Submission Files":
//     "Upload", a component, lt31d-new.pdf, "Continue", "Close" on step 2; the list, reloaded, read again;
//     "Upload", the author's file to revise, lt31d-revision.pdf, "Continue", "Close"; the same reads
//   galley (OJS article 17, OPS preprint 2, both published), dbarnes, "Galleys": "PDF" › "Change File",
//     lt31d-galley.pdf, "Close" on step 1; a visitor's download of "PDF" before and after
//   reviewer (OJS jjanssen on 12, OMP alzacharia on 2): accept, step 3, "Upload File", lt31d-reviewer.pdf,
//     "Close" on step 1; "Reviewer Files"; "Submit Review"; dbarnes reads "Read Review" › "Reviewer Files"
// MODE=nb, the neighbours alone (read with the fix in and out), dbarnes:
//   (PART=lists,reviewer,newgalley,edit narrows)
//   lists (OJS submission 8, OMP submission 10): "Complete" keeps; "Cancel" on step 2 takes back; "Close"
//     with nothing chosen; "Close" with a component chosen and nothing uploaded; "Close" on step 1 after
//     the upload; "Close" on step 2 refused in the question, then "Complete"; Escape on step 2; "Close" on step 3
//     ("File Added"); "Add Another File", then "Close" on step 1
//   reviewer (OJS jjanssen on 20, OMP jjanssen on 17), "Reviewer Files", at once and reloaded: "Close" and
//     "Cancel" on step 1 after the upload; "Complete"
//   newgalley (OJS submission 5, OPS preprint 1): "Add galley", its first file, "Close" on step 1
//   uploading (OJS submission 8, OMP submission 10; by name only): a 1.5 MB file over a slow line, "Close"
//     and then "Cancel" on step 1 while it is still uploading; the list once the server has answered
//   recover (by name only): after a revision and "Close" (OJS submission 8, OMP submission 10), the row's "More
//     Information" > "History", each line's "Download"; the same for a galley (OJS article 17, OPS preprint 2), and
//     the submission's "Activity Log"; the reviewer (OJS jjanssen on 20, OMP jjanssen on 17): the row's controls
//     after a reload, "Delete"; a second file kept by "Close", "Submit Review", the row's controls then
//   edit, the galley window (OJS article 17, OPS preprint 2): "Edit", the label changed, "Close" refused, "Close" accepted
//
// Reset first: npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):  PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/upload-wizard-close-keeps-file/walk.js
// Run (3.5):   the same with PKP_E2E_LINE=stable-3_5_0 in front (and the line fleet's feature)
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.MODE || 'walk';
const PARTS = (process.env.PART || (process.env.MODE === 'nb' ? 'lists,reviewer,newgalley,edit' : 'list,galley,reviewer')).split(',');
const COMPONENT = {ojs: 'Article Text', omp: 'Book Manuscript'};
const LIST = MODE === 'nb' ? {ojs: 8, omp: 10} : {ojs: 4, omp: 3};
const GALLEY = {ojs: {id: 17, publication: 18, path: 'article/view/17'}, ops: {id: 2, publication: 2, path: 'preprint/view/2'}};
const REVIEW = {ojs: {id: 12, username: 'jjanssen', name: 'Julie Janssen', recommendation: 'Accept Submission'}, omp: {id: 2, username: 'alzacharia', name: 'Al Zacharia', recommendation: null}};
const NEW_GALLEY = {ojs: {id: 5, publication: 6, component: 'Article Text'}, ops: {id: 1, publication: 1, component: 'Preprint Text'}};
const NB_REVIEW = {ojs: {id: 20, username: 'jjanssen'}, omp: {id: 17, username: 'jjanssen'}};

forEachApp(async (app) => {
    const out = {};
    const fact = (k, v) => { out[k] = v; record(`close-${MODE}`, {[k]: v}, {merge: true}); console.log('[close]', app.name, k, JSON.stringify(v).slice(0, 900)); };
    const step = async (k, fn) => {
        try { const v = await fn(); if (v !== undefined) fact(k, v); return v; } catch (e) {
            fact(`${k}-FAILED`, String(e.stack || e).split('\n').slice(0, 4).join(' | '));
            return null;
        }
    };
    const {page} = await launch(app);
    const answers = L.questions(page);
    const requests = L.watchWizard(page);
    const slog = serverLog(app), mark = slog.mark();
    const snap = async (name) => { record(`close-${name}`, await screen(page)); await shot(page, `close-${name}`); };
    const lists = async (name, id) => {
        await step(`${name}-list-at-once`, () => L.listRows(page));
        await L.openWorkflow(page, app, id);
        await step(`${name}-list-reloaded`, () => L.listRows(page));
        fact(`${name}-stored`, L.stored(app, id));
    };
    const galleysPage = async (g) => {
        await L.openWorkflow(page, app, g.id, app.line === 'stable-3_5_0' ? 'publication_galleys' : `publication_${g.publication}_galleys`);
        await L.galleyRow(page, 'PDF').waitFor({timeout: L.T});
    };

    if (MODE === 'walk') {
        if (PARTS.includes('list') && LIST[app.name]) {
            const id = LIST[app.name];
            await signIn(page, 'dbarnes');
            await L.openWorkflow(page, app, id);
            const before = await step('list-before', () => L.listRows(page));
            fact('list-before-stored', L.stored(app, id));
            await step('new', async () => {
                await L.openUpload(page);
                await L.choose(page, COMPONENT[app.name]);
                await L.pick(page, L.pdf('lt31d-new.pdf', 'lt31d new file'));
                await L.next(page, '2. Review Details');
                await snap('new-step2');
                return L.leave(page, 'Close', answers, requests);
            });
            await snap('new-after');
            await lists('new', id);
            await step('revision', async () => {
                await L.openUpload(page);
                const name = L.stored(app, id)[0].split('|')[2];
                const revised = await L.chooseRevised(page, name.slice(0, 40));
                const answer = await L.pick(page, L.pdf('lt31d-revision.pdf', 'lt31d revision'));
                await L.next(page, '2. Review Details');
                return {revised, answer, left: await L.leave(page, 'Close', answers, requests)};
            });
            await lists('revision', id);
            await snap('revision-after');
            const last = out['revision-list-reloaded'] || [];
            fact('list-verdict', {before: before && before.length, after: last.length, listsNew: last.some((r) => r.includes('lt31d-new')), listsRevision: last.some((r) => r.includes('lt31d-revision'))});
            await signOut(page).catch(() => {});
        }
        if (PARTS.includes('galley') && GALLEY[app.name]) {
            const g = GALLEY[app.name];
            const visitor = await launch(app, {record: false});
            const before = await step('galley-visitor-before', () => L.visitorDownload(visitor.page, app, g.path, 'PDF'));
            const file = L.pdf('lt31d-galley.pdf', 'lt31d galley file');
            await signIn(page, 'dbarnes');
            await step('galley', async () => {
                await galleysPage(g);
                const status = L.flat(await page.getByRole('dialog').first().innerText(), 300);
                const items = await L.galleyAction(page, 'PDF', 'Change File');
                await L.wizardReady(page);
                await L.pick(page, file);
                await snap('galley-step1');
                return {status, items, left: await L.leave(page, 'Close', answers, requests)};
            });
            await snap('galley-after');
            fact('galley-stored', L.stored(app, g.id));
            const fresh = await launch(app, {record: false});
            const after = await step('galley-visitor-after', () => L.visitorDownload(fresh.page, app, g.path, 'PDF'));
            fact('galley-verdict', {uploaded: file.sha, before: before && before.sha, after: after && after.sha});
            await signOut(page).catch(() => {});
        }
        if (PARTS.includes('reviewer') && REVIEW[app.name]) {
            const r = REVIEW[app.name];
            await signIn(page, r.username);
            await step('reviewer', async () => {
                await L.reviewerToStep3(page, app, r.id);
                await L.review(page, app).uploadFileLink.click();
                await L.wizardReady(page);
                await L.pick(page, L.pdf('lt31d-reviewer.pdf', 'lt31d reviewer file'));
                return L.leave(page, 'Close', answers, requests);
            });
            await step('reviewer-files-at-once', () => L.reviewerFiles(page));
            await snap('reviewer-after');
            await step('reviewer-submitted', () => L.submitReview(page, app, r.recommendation));
            await signOut(page).catch(() => {});
            await signIn(page, 'dbarnes');
            await step('editor-reviewer-files', () => L.editorReadsReview(page, app, r.id, r.name));
            await snap('editor-read-review');
            fact('reviewer-stored', L.stored(app, r.id));
        }
    } else {
        await signIn(page, 'dbarnes');
        const id = LIST[app.name];
        if (PARTS.includes('lists') && id) {
            await L.openWorkflow(page, app, id);
            await step('nb-before', () => L.listRows(page));
            // one window per case: `until` is the step to reach, null for no upload at all
            const run = (name, {component = true, until = '1. Upload File', act}) => step(`nb-${name}`, async () => {
                await L.openUpload(page);
                if (component) await L.choose(page, COMPONENT[app.name]);
                if (until) await L.pick(page, L.pdf(`lt31d-${name}.pdf`, `lt31d ${name}`));
                if (until && until !== '1. Upload File') await L.next(page, '2. Review Details');
                if (until === '3. Confirm') await L.next(page, '3. Confirm');
                const left = await act();
                if (await L.wizardStep(page)) { await page.reload(); await idle(page); }
                const atOnce = (await L.listRows(page)).some((r) => r.includes(`lt31d-${name}.pdf`));
                await page.reload(); await idle(page);
                return {left, listedAtOnce: atOnce, listedReloaded: (await L.listRows(page)).some((r) => r.includes(`lt31d-${name}.pdf`))};
            });
            const go = (how, answer) => L.leave(page, how, answers, requests, answer);
            await run('complete', {until: '3. Confirm', act: () => go('Complete')});
            await run('cancel', {until: '2. Review Details', act: () => go('Cancel')});
            await run('untouched', {component: false, until: null, act: () => go('Close')});
            await run('component-only', {until: null, act: () => go('Close')});
            await run('close-step1', {act: () => go('Close')});
            await run('refused', {until: '2. Review Details', act: async () => {
                const refused = await go('Close', 'dismiss');
                if (!(await L.wizardStep(page))) return {refused, then: 'the window had closed'};
                await L.next(page, '3. Confirm');
                return {refused, then: await go('Complete')};
            }});
            await run('escape', {until: '2. Review Details', act: () => go('Escape')});
            await run('close-step3', {until: '3. Confirm', act: () => go('Close')});
            await run('another', {until: '3. Confirm', act: async () => {
                await L.wizard(page).locator('#newFile').click();
                await L.wizard(page).getByRole('tab', {name: '1. Upload File', exact: true}).and(page.locator('[aria-selected="true"]')).waitFor({timeout: L.T});
                await idle(page);
                return go('Close');
            }});
            fact('nb-stored', L.stored(app, id));
        }
        const g = GALLEY[app.name];
        if (PARTS.includes('uploading') && id) {
            for (const how of ['Close', 'Cancel']) {
                await step(`uploading-${how}`, async () => {
                    await L.openWorkflow(page, app, id);
                    await L.listRows(page);
                    await L.openUpload(page);
                    await L.choose(page, COMPONENT[app.name]);
                    const file = L.pdf(`lt31d-slow-${how}.pdf`, `lt31d slow ${how}`, 1_500_000);
                    const upload = await L.pickSlowly(page, file, 150_000);
                    let answered = false;
                    upload.answered.then(() => { answered = true; });
                    const w = L.wizard(page);
                    await snap(`uploading-${how}`);
                    const uploadingAtPress = (await w.locator('.uploading').count()) > 0 && !answered;
                    const left = await L.leave(page, how, answers, requests);
                    const answer = await upload.answered;
                    await upload.restore();
                    await L.sleep(1500);
                    const listed = (rows) => rows.some((r) => r.includes(file.name));
                    const window = await L.wizardStep(page);
                    const atOnce = window ? 'window open' : listed(await L.listRows(page));
                    await L.openWorkflow(page, app, id);
                    return {left, uploadingAtPress, answer, window, atOnce, reloaded: listed(await L.listRows(page)), stored: L.stored(app, id).filter((r) => r.includes(file.name))};
                });
            }
        }
        if (PARTS.includes('recover')) {
            if (id) {
                await step('recover-list', async () => {
                    await L.openWorkflow(page, app, id);
                    await L.listRows(page);
                    const name = L.stored(app, id)[0].split('|')[2];
                    const original = await L.listDownload(page, name);
                    await L.openUpload(page);
                    await L.chooseRevised(page, name.slice(0, 40));
                    const file = L.pdf('lt31d-recover.pdf', 'lt31d recover');
                    await L.pick(page, file);
                    const left = await L.leave(page, 'Close', answers, requests);
                    await L.openWorkflow(page, app, id);
                    await L.listRows(page);
                    const items = await L.rowAction(page, L.listRow(page, 'lt31d-recover'), 'More Information');
                    const history = await L.readLog(page);
                    return {original, uploaded: file.sha, left, items, history, back: history.lines.some((l) => l.download && l.download.sha === original.sha)};
                });
            }
            if (g) {
                await step('recover-galley', async () => {
                    const visitor = await launch(app, {record: false});
                    const original = await L.visitorDownload(visitor.page, app, g.path, 'PDF');
                    await galleysPage(g);
                    await L.galleyAction(page, 'PDF', 'Change File');
                    await L.wizardReady(page);
                    await L.pick(page, L.pdf('lt31d-galley.pdf', 'lt31d galley file'));
                    const left = await L.leave(page, 'Close', answers, requests);
                    await galleysPage(g);
                    const items = await L.rowAction(page, L.galleyRow(page, 'PDF'), 'More Information');
                    const has = (log) => log.lines.some((l) => l.download && l.download.sha === original.sha);
                    const history = items.includes('More Information') ? await L.readLog(page) : null;
                    await galleysPage(g);
                    await L.openActivityLog(page);
                    const log = await L.readLog(page);
                    return {original: original.sha, left, items, history, back: history && has(history), log: {lines: log.lines.filter((l) => l.download || /galley|lt31d/.test(l.cells.join(' '))), back: has(log)}};
                });
            }
            if (NB_REVIEW[app.name]) {
                const r = NB_REVIEW[app.name];
                await signOut(page).catch(() => {});
                await signIn(page, r.username);
                await step('recover-reviewer', async () => {
                    await L.reviewerToStep3(page, app, r.id);
                    const w = L.review(page, app);
                    const keep = async (name) => {
                        await w.uploadFileLink.click();
                        await L.wizardReady(page);
                        await L.pick(page, L.pdf(name, name));
                        await L.leave(page, 'Close', answers, requests);
                        await page.reload(); await idle(page);
                        return L.reviewerFiles(page);
                    };
                    const controls = async (name) => (await (await w.reviewerFileActions(w.reviewerFileRow(name))).getByRole('link').allInnerTexts()).map((t) => L.flat(t, 40));
                    const kept = await keep('lt31d-r-delete.pdf');
                    const offered = await controls('lt31d-r-delete.pdf');
                    await page.reload(); await idle(page);
                    await L.reviewerFiles(page);
                    await w.deleteReviewerFile('lt31d-r-delete.pdf');
                    const deleted = await L.reviewerFiles(page);
                    await keep('lt31d-r-sent.pdf');
                    const submitted = await L.submitReview(page, app, app.name === 'ojs' ? 'Accept Submission' : null);
                    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${r.id}`));
                    await idle(page);
                    await page.getByRole('link', {name: /^3\. /}).click(); // the review opens on "4. Completion"
                    await idle(page);
                    await snap('recover-reviewer-submitted');
                    const after = await L.reviewerFiles(page).catch((e) => `not read: ${L.flat(e.message, 100)}`);
                    return {kept, offered, deleted, submitted, after, offeredAfter: await controls('lt31d-r-sent.pdf').catch((e) => `none: ${L.flat(e.message, 100)}`)};
                });
                await signOut(page).catch(() => {});
                await signIn(page, 'dbarnes');
            }
        }
        if (PARTS.includes('reviewer') && NB_REVIEW[app.name]) {
            const r = NB_REVIEW[app.name];
            await signOut(page).catch(() => {});
            await signIn(page, r.username);
            await step('nb-reviewer', async () => {
                await L.reviewerToStep3(page, app, r.id);
                const upload = async (name) => {
                    await L.review(page, app).uploadFileLink.click();
                    await L.wizardReady(page);
                    await L.pick(page, L.pdf(name, name));
                };
                const read = async () => {
                    const atOnce = await L.reviewerFiles(page);
                    await page.reload(); await idle(page);
                    return {atOnce, reloaded: await L.reviewerFiles(page)};
                };
                await upload('lt31d-r-close.pdf');
                const close = {left: await L.leave(page, 'Close', answers, requests), ...await read()};
                await upload('lt31d-r-cancel.pdf');
                const cancel = {left: await L.leave(page, 'Cancel', answers, requests), ...await read()};
                await upload('lt31d-r-complete.pdf');
                await L.next(page, '2. Review Details');
                await L.next(page, '3. Confirm');
                const complete = {left: await L.leave(page, 'Complete', answers, requests), ...await read()};
                return {close, cancel, complete};
            });
            await signOut(page).catch(() => {});
            await signIn(page, 'dbarnes');
        }
        if (PARTS.includes('newgalley') && NEW_GALLEY[app.name]) {
            const n = NEW_GALLEY[app.name];
            await step('nb-new-galley', async () => {
                await L.openWorkflow(page, app, n.id, app.line === 'stable-3_5_0' ? 'publication_galleys' : `publication_${n.publication}_galleys`);
                await L.galleyManager(page).locator('button').filter({hasText: /^\s*Add galley\s*$/}).click();
                const label = page.getByRole('dialog').locator('input[name="label"]').last();
                await label.waitFor({timeout: L.T});
                await idle(page);
                await label.fill('lt31d PDF');
                await page.getByRole('dialog').filter({has: page.locator('input[name="label"]')}).last().getByRole('button', {name: 'Save', exact: true}).last().click();
                await L.wizardReady(page);
                await L.choose(page, n.component);
                await L.pick(page, L.pdf('lt31d-new-galley.pdf', 'lt31d new galley'));
                const left = await L.leave(page, 'Close', answers, requests);
                return {left, stored: L.stored(app, n.id).filter((r) => r.includes('lt31d'))};
            });
        }
        if (PARTS.includes('edit') && g) {
            await step('nb-galley-edit', async () => {
                await galleysPage(g);
                await L.galleyAction(page, 'PDF', 'Edit');
                const label = page.locator('input[name="label"]').last();
                await label.waitFor({timeout: L.T});
                await idle(page);
                await label.fill('lt31d label');
                await label.blur();
                const close = async (answer) => {
                    const from = answers.asked.length;
                    answers.next = answer;
                    await page.getByRole('dialog').filter({has: page.locator('input[name="label"]')}).last().getByRole('button', {name: 'Close', exact: true}).first().click();
                    await label.waitFor({state: 'hidden', timeout: 2500}).catch(() => {});
                    return {asked: answers.asked.slice(from), open: await label.isVisible().catch(() => false)};
                };
                const refused = await close('dismiss');
                const accepted = await close('accept');
                await idle(page);
                return {refused, accepted, row: L.flat(await L.galleyRow(page, 'PDF').innerText(), 100)};
            });
        }
    }
    fact('questions', answers.asked);
    fact('server-log', slog.since(mark));
});
