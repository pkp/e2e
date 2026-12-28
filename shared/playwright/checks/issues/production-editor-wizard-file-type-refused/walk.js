// The walk of the issue report docs/issues/pkp-lib-10929-*.md: a Production editor starts a submission
// and is refused at the wizard's "Upload Files". On PKP's default test dataset (a dataset fleet,
// harness.md "Dataset fleets"), OJS and OMP; a preprint server has no Production editor.
// Every step is recorded and none throws past its own record, so the same script reads the state a fix brings.
//
// MODE=walk (default): admin makes mfritz a Production editor and nothing else; mfritz starts a
//   submission, "Upload Files": "Add File", the kind ("Article Text" / "Book Manuscript"), "Other",
//   "Edit", "Remove"; then "Continue" to "Review" and, when it is offered, "Submit".
// MODE=round (after walk, no reset): mfritz ticks "Author" on Profile > "Roles", starts another submission and
//   finishes it; then opens the first one again.
// MODE=saved (after walk, no reset): rvaca opens the "Production editor" role on Settings > Users & Roles > "Roles"
//   and presses "OK" with nothing changed; mfritz opens the first submission again and gives the file its kind.
// MODE=nb, the neighbours: rvaca (manager alone), dbarnes (editor), admin start a submission and give a file its kind.
// MODE=kept: as walk's start, but mfritz keeps "Copyeditor" beside "Production editor". MODE=round goes on from it too.
// MODE=two: admin gives dbarnes "Production editor" beside the editor role they hold; dbarnes does the same.
// MODE=chapter (OMP): admin makes svogt a "Chapter Author" and nothing else; svogt does the same.
// MODE=roundtwo (after two) and roundchapter (after chapter), no reset: that user ticks "Author" on Profile > "Roles"
//   and starts another submission (dbarnes once with "Submit As" as it arrives, once with "Author").
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   MODE=walk PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs,omp shared/playwright/checks/issues/production-editor-wizard-file-type-refused/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
const {forEachApp, launch, signIn, signOut, screen, shot, record, outFile} = require('../../../probe');
const fs = require('fs');
const H = require('./lib.js');

const MODE = process.env.MODE || 'walk';

forEachApp(async (app) => {
    const w = H.WORDS[app.name];
    if (!w) { console.log(`[${app.name}] no Production editor: not walked`); return; }
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const {page, close} = await launch(app);
    const step = async (key, fn) => {
        try { o[key] = await fn(); } catch (e) { o[key] = {threw: H.flat(e.message, 500)}; }
        console.log(`[${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 1800));
        record(`${MODE}-${key}`, await screen(page).catch(() => ({url: page.url()})));
        await shot(page, `${MODE}-${key}`).catch(() => {});
        record(`facts-${MODE}`, o);
        return o[key];
    };
    /** Start a submission as `user` and give a file its kind; `finish` goes on to "Submit". */
    const submitAs = async (user, key, {finish = false, as = null} = {}) => {
        const b = await step(`${key}Begin`, async () => {
            const r = await H.begin(page, app, `lr1228h ${key} ${user}`, as);
            return {...r, ...H.stored(app, user, r.id)};
        });
        await step(`${key}Add`, async () => { await H.toUploadFiles(page); return H.watched(page, () => H.addFile(page)); });
        await step(`${key}Kind`, () => H.watched(page, () => H.fileButton(page, w.kind).click({timeout: 10_000})));
        await H.closeDialogs(page);
        if (finish) {
            const r = await step(`${key}Review`, () => H.toReview(page));
            if (r.submit === 'enabled') await step(`${key}Submit`, () => H.submit(page));
        }
        return b;
    };
    try {
        if (MODE === 'walk') {
            await signIn(page, 'admin');
            await step('role', () => H.setRoles(page, app, {username: 'mfritz', tick: ['Production editor'], untick: ['Copyeditor']}));
            await signOut(page);
            await signIn(page, 'mfritz');
            const b = await submitAs('mfritz', 'pe');
            fs.writeFileSync(outFile('first.json'), JSON.stringify({id: b.id}));
            if (await H.fileButton(page, 'Other').count()) {
                await step('peOther', () => H.watched(page, () => H.fileButton(page, 'Other').click({timeout: 10_000})));
                // the window "Other" opens: its first kind, "Save"
                await step('peOtherSave', () => H.watched(page, async () => {
                    const win = page.getByRole('dialog').last();
                    await win.getByRole('radio').first().check({timeout: 10_000});
                    await win.getByRole('button', {name: 'Save', exact: true}).click({timeout: 10_000});
                }));
                await H.closeDialogs(page);
                await H.closeDialogs(page);
            }
            await step('peRemove', () => H.watched(page, async () => {
                await H.fileButton(page, 'Remove').click({timeout: 10_000});
                await H.sleep(700);
                if (process.env.REMOVE !== 'no') await page.getByRole('dialog').last().getByRole('button', {name: 'Yes', exact: true}).click({timeout: 10_000});
            }));
            await H.closeDialogs(page);
            // reload, as a person would, and add the file again when the first was removed
            await step('peReload', async () => {
                await page.reload();
                await H.toUploadFiles(page);
                const r = {panel: H.flat(await H.panel(page).innerText())};
                if (!(await page.locator('.listPanel__item--submissionFile').count())) {
                    r.again = await H.watched(page, () => H.addFile(page));
                    r.kind = await H.watched(page, () => H.fileButton(page, w.kind).click({timeout: 10_000}));
                    await H.closeDialogs(page);
                }
                return r;
            });
            const r = await step('peReview', () => H.toReview(page));
            if (r.submit === 'enabled') await step('peSubmit', () => H.submit(page));
            await step('peAfter', async () => H.stored(app, 'mfritz', b.id));
        }
        if (MODE === 'kept') {
            await signIn(page, 'admin');
            await step('role', () => H.setRoles(page, app, {username: 'mfritz', tick: ['Production editor']}));
            await signOut(page);
            await signIn(page, 'mfritz');
            const b = await submitAs('mfritz', 'kept', {finish: true});
            fs.writeFileSync(outFile('first.json'), JSON.stringify({id: b.id}));
        }
        if (MODE === 'roundtwo' || (MODE === 'roundchapter' && app.name === 'omp')) {
            const user = MODE === 'roundtwo' ? 'dbarnes' : 'svogt';
            await signIn(page, user);
            await step('tickAuthor', async () => ({offered: await H.tickOwnRole(page, app, 'Author'), ...H.stored(app, user)}));
            await submitAs(user, 'asOffered', {finish: true});
            if (MODE === 'roundtwo') await submitAs(user, 'asAuthor', {finish: true, as: 'Author'});
        }
        if (MODE === 'round') {
            const {id} = JSON.parse(fs.readFileSync(outFile('first.json'), 'utf8'));
            await signIn(page, 'mfritz');
            await step('tickAuthor', async () => ({offered: await H.tickOwnRole(page, app, 'Author'), ...H.stored(app, 'mfritz')}));
            await submitAs('mfritz', 'round', {finish: true});
            await step('first', async () => {
                await page.goto(app.url(`/index.php/${app.contextPath}/en/submission?id=${id}`));
                await H.toUploadFiles(page);
                const none = !(await page.locator('.listPanel__item--submissionFile').count());
                return {add: none ? await H.watched(page, () => H.addFile(page)) : null, kind: await H.watched(page, () => H.fileButton(page, w.kind).click({timeout: 10_000}))};
            });
        }
        if (MODE === 'saved') {
            const {id} = JSON.parse(fs.readFileSync(outFile('first.json'), 'utf8'));
            const {RolesTab} = require('../../../pages/RolesConfigurationPages.js');
            const stages = app.name === 'omp'
                ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production']
                : ['Submission', 'Review', 'Copyediting', 'Production'];
            await signIn(page, 'rvaca');
            await step('roleSaved', async () => {
                const tab = new RolesTab(page, app.contextPath, {stages});
                await tab.goto();
                const before = await tab.boxStates('Production editor');
                const win = await tab.openEdit('Production editor');
                await win.save();
                await tab.reload();
                return {before, after: await tab.boxStates('Production editor')};
            });
            await signOut(page);
            await signIn(page, 'mfritz');
            await step('savedKind', async () => {
                await page.goto(app.url(`/index.php/${app.contextPath}/en/submission?id=${id}`));
                await H.toUploadFiles(page);
                return H.watched(page, () => H.fileButton(page, w.kind).click({timeout: 10_000}));
            });
        }
        if (MODE === 'nb') {
            for (const user of ['rvaca', 'dbarnes', 'admin']) {
                await signIn(page, user);
                await submitAs(user, `nb${user}`);
                await signOut(page);
            }
        }
        if (MODE === 'two') {
            await signIn(page, 'admin');
            await step('role', () => H.setRoles(page, app, {username: 'dbarnes', tick: ['Production editor']}));
            await signOut(page);
            await signIn(page, 'dbarnes');
            await submitAs('dbarnes', 'two');
        }
        if (MODE === 'chapter' && app.name === 'omp') {
            await signIn(page, 'admin');
            await step('role', () => H.setRoles(page, app, {username: 'svogt', tick: ['Chapter Author'], untick: ['Copyeditor']}));
            await signOut(page);
            await signIn(page, 'svogt');
            await submitAs('svogt', 'chapter', {finish: true});
        }
    } finally {
        record(`facts-${MODE}`, o);
        await close();
    }
});
