// Issue walk of pkp/pkp-lib#14128 (docs/issues/pkp-lib-14128-lists-in-guidelines-shown-as-plain-lines.md):
// lists and quotes typed into "Review Guidelines" reach the reviewer as plain lines, and numbered lists
// and quotes typed into the author guidance reach the author as plain lines. On PKP's default test
// dataset (a dataset fleet, harness.md "Dataset fleets"), `publicknowledge`; the kit builds nothing.
// Every step is recorded and none throws, so the same script reads the state a fix brings.
//
// MODE=walk (default): the Steps. The reviewer half runs on OJS and OMP, the author half on all three.
// MODE=reach: a bulleted and numbered list in a submission's abstract, read by the reviewer at step 1.
// MODE=form (OJS, OMP): a list pasted into a review form's and an item's "Description", read in the
//   form's "Preview" and by the reviewer at step 3.
// MODE=round (OJS, OMP): the abstract with lists, read by a reviewer in "Read Round 1 Review".
// MODE=copyright: the journal's copyright notice, read by the author on the submission form's last step.
// MODE=nb, the neighbour alone (with a fix in and out): the untouched default texts and a legacy page
//   that already uses the class, with every element's place on the page: step 2 without guidelines,
//   the start page's default checklist, Profile › "Notifications".
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/lists-in-guidelines-shown-as-plain-lines/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature.
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib.js');
const X = require('./reach.js');

const MODE = process.env.MODE || 'walk';
// The reviewer and submission of each mode: reviews not yet answered in the dataset.
const REVIEW = {
    ojs: {walk: ['jjanssen', 12], nb: ['phudson', 12], reach: ['cturner', 20], form: ['shellier', 20, 'Stephen Hellier'],
        round: ['amccrae', 10, 'Aisla McCrae', 'McCrae']},
    omp: {walk: ['gfavio', 2], nb: ['alzacharia', 2], reach: ['cturner', 18], form: ['shellier', 18, 'Stephen Hellier'],
        round: ['agallego', 16, 'Adela Gallego', 'Gallego']},
};
const AUTHOR = {ojs: 'ckwantes', omp: 'aclark', ops: 'ckwantes'};

forEachApp(async (app) => {
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const {page, close} = await launch(app);
    const ctx = {contextPath: app.contextPath};
    const url = (p) => app.url(`/index.php/${app.contextPath}/en/${p}`);
    const step = async (key, fn) => {
        try { o[key] = await fn(); } catch (e) { o[key] = {threw: L.flat(e.message, 500)}; }
        console.log(`[14128 ${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 2500));
        record(`14128-${MODE}-${key}`, await screen(page).catch(() => ({url: page.url()})));
        await shot(page, `14128-${MODE}-${key}`).catch(() => {});
        record(`14128-facts-${MODE}`, o);
    };
    const review = (REVIEW[app.name] || {})[MODE];
    const startPage = async () => {
        await page.goto(url('submission'));
        await page.getByRole('button', {name: 'Begin Submission'}).waitFor({timeout: L.T});
        await idle(page);
    };
    // every visible element's place, to compare a page with the fix in and out
    const places = (sel) => page.locator(sel).first().evaluate((el) =>
        [...el.querySelectorAll('*')].filter((n) => n.getClientRects().length).map((n) => {
            const r = n.getBoundingClientRect();
            return `${n.tagName.toLowerCase()} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`;
        }));
    /** As the editor: lists typed into the submission's "Abstract", "Save". */
    const typeAbstract = async () => {
        await signIn(page, 'dbarnes', ctx);
        await page.goto(url(`dashboard/editorial?workflowSubmissionId=${review[1]}`));
        await page.getByRole('link', {name: 'Title & Abstract', exact: true}).or(page.getByRole('button', {name: 'Title & Abstract', exact: true})).or(page.getByRole('treeitem', {name: 'Title & Abstract', exact: true})).first().click({timeout: L.T});
        await idle(page);
        const typed = await L.typeFormatted(page, 'titleAbstract-abstract-control');
        const saved = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/publications\/\d+/.test(r.url()), {timeout: L.T});
        await page.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).last().click();
        return {...typed, status: (await saved).status()};
    };
    try {
        if (MODE === 'walk') {
            if (review) {
                await step('typeGuidelines', async () => {
                    await signIn(page, 'dbarnes', ctx);
                    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
                    await new ReviewSettingsPage(page, app.contextPath).goto('Reviewer Guidance');
                    await idle(page);
                    const typed = await L.typeFormatted(page, 'reviewerGuidance-reviewGuidelines-control');
                    return {...typed, status: await L.save(page, page.locator('#reviewerGuidance'))};
                });
                await step('reviewerStep2', async () => {
                    await signOut(page);
                    await signIn(page, review[0], ctx);
                    await L.openReview(page, app, review[1]);
                    const form = await L.accept(page);
                    return {text: await form.locator('#reviewStep2').innerText().catch(() => null), drawn: await L.drawn(form)};
                });
                await step('reviewerStep3Window', async () => {
                    const {link, dialog} = await L.openGuidelinesWindow(page);
                    return {link, text: await dialog.innerText(), drawn: await L.drawn(dialog)};
                });
                await page.goto('about:blank');
            }
            await step('typeAuthorGuidance', async () => {
                if (review) await signOut(page);
                await signIn(page, 'dbarnes', ctx);
                await page.goto(url('management/settings/workflow'));
                await page.getByRole('tab', {name: 'Author Guidance', exact: true}).click();
                const panel = page.locator('#instructions');
                await panel.waitFor({timeout: L.T});
                await idle(page);
                const id = 'submissionGuidanceSettings-beginSubmissionHelp-control';
                const label = L.flat(await page.locator('.pkpFormField--richTextarea').filter({has: page.locator(`iframe[id^="${id}"]`)}).first().locator('.pkpFormFieldLabel').first().innerText());
                const typed = await L.typeFormatted(page, id);
                return {label, ...typed, status: await L.save(page, panel)};
            });
            await step('authorStart', async () => {
                await signOut(page);
                await signIn(page, AUTHOR[app.name], ctx);
                await startPage();
                const box = page.locator('.semantic-defaults').filter({hasText: L.LINES.intro}).first();
                return {text: await box.innerText(), drawn: await L.drawn(box)};
            });
        }
        if (MODE === 'reach' && review) {
            await step('typeAbstract', typeAbstract);
            await step('reviewerStep1', async () => {
                await page.goto('about:blank');
                await signOut(page);
                await signIn(page, review[0], ctx);
                await L.openReview(page, app, review[1]);
                return {drawn: await L.drawn(page.locator('form#reviewStep1Form'))};
            });
        }
        if (MODE === 'form' && review) {
            await step('reviewForm', async () => {
                await signIn(page, 'dbarnes', ctx);
                return X.createReviewForm(page, app, 'lr1228d form');
            });
            await step('giveForm', () => X.giveReviewForm(page, app, review[1], review[2], 'lr1228d form'));
            await step('reviewerStep3Form', async () => {
                await page.goto('about:blank');
                await signOut(page);
                await signIn(page, review[0], ctx);
                await L.openReview(page, app, review[1]);
                await L.accept(page);
                await page.getByRole('button', {name: 'Continue to Step #3'}).click();
                const form = page.locator('form#reviewStep3Form');
                await form.getByText('lr1228d question').first().waitFor({timeout: L.T});
                await idle(page);
                return {drawn: (await L.drawn(form)).filter((d) => d.text.includes('pasted'))};
            });
        }
        if (MODE === 'round' && review) {
            await step('typeAbstract', typeAbstract);
            await step('askAgain', () => X.askAgain(page, app, review[1], {name: review[2], search: review[3]}));
            await step('roundOneWindow', async () => {
                await page.goto('about:blank');
                await signOut(page);
                await signIn(page, review[0], ctx);
                const dialog = await X.openRoundOne(page, app, review[1]);
                return {text: L.flat(await dialog.innerText(), 1500), drawn: await L.drawn(dialog)};
            });
        }
        if (MODE === 'copyright') {
            await step('typeNotice', async () => {
                await signIn(page, 'dbarnes', ctx);
                await page.goto(url('management/settings/workflow'));
                await page.getByRole('tab', {name: 'Author Guidance', exact: true}).click();
                const panel = page.locator('#instructions');
                await panel.waitFor({timeout: L.T});
                await idle(page);
                return {...(await L.typeFormatted(page, 'submissionGuidanceSettings-copyrightNotice-control')), status: await L.save(page, panel)};
            });
            await step('authorLastStep', async () => {
                await signOut(page);
                await signIn(page, AUTHOR[app.name], ctx);
                const at = await X.openLastWizardStep(page, app, 'lr1228d copyright', app.name === 'ojs' ? 'Articles' : app.name === 'ops' ? 'Preprints' : null);
                const box = page.locator('.semantic-defaults').filter({hasText: L.LINES.intro}).filter({visible: true}).first();
                return {at, drawn: await L.drawn(box)};
            });
        }
        if (MODE === 'nb') {
            if (review) {
                await step('nbStep2NoGuidelines', async () => {
                    await signIn(page, review[0], ctx);
                    await L.openReview(page, app, review[1]);
                    const form = await L.accept(page);
                    return {text: await form.innerText(), places: await places('form#reviewStep2Form')};
                });
                await signOut(page);
            }
            await step('nbStartDefault', async () => {
                await signIn(page, AUTHOR[app.name], ctx);
                await startPage();
                return {drawn: await L.drawn(page.locator('main')), places: await places('main')};
            });
            await step('nbNotifications', async () => {
                await page.goto(url('user/profile/notificationSettings'));
                await page.locator('.semantic-defaults form').first().waitFor({timeout: L.T});
                await idle(page);
                return {places: await places('.semantic-defaults')};
            });
        }
    } finally {
        await close();
    }
});
