// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U42-citations-and-references.spec.js
 *
 * Citations & references — OMP suite, one test per canonical scenario
 * (S1–S9), in the press's own words: the Press Manager, a monograph, the
 * catalog's book page, the Series editor in the Section Editor's part.
 * Spec: lines/stable-3_5_0/docs/specs/U42-citations-and-references.md
 *
 * Deliberately NOT covered, by register ID (a 🐞 is never asserted as the
 * contract; the spec's Coverage section is the record of everything else
 * left out): A24, A30, A32.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S1–S3 run on publicknowledge on their own scratch
 * monographs (a unique tag, M5); S1's submitter and the mailbox control's
 * recipient are throwaway accounts made on a scratch press of their own, so
 * the mailbox read is scoped to an address nobody else writes to (A8), and
 * the control is sent there by that press's own manager: a discussion opened
 * by `manager.maya` would leave the seeded account a Tasks item other suites
 * count. S4–S9 run on scratch presses with throwaway accounts, as footnote s
 * says. S4 changes the References setting on the Settings screen because
 * that screen is what the scenario tests. A link of a published page is
 * pressed with example.org stubbed in the page's own context (the browser is
 * not behind the install's dead proxy), and only the address it opens is
 * read.
 *
 * Every absence is read settled and paired with a positive control taken
 * the same way (M4, M6). Waits are web-first or bounded by the screen's own
 * API answer (A5). Everything runs in the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {ReviewerAssignmentsPage, ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {
    CITATIONS_TEXT: TEXT,
    ReferencesPage,
    ReferencesSettings,
    WizardCitations,
    landingReferences,
    expectItalic,
    expectLowered,
    expectNothingAsked,
    expectTopToBottom,
    opensInSameTab,
    questionWindow,
} = require('../../../../shared/playwright/pages/CitationsPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {MonographLandingPage, bookUrl} = require('../pages/MonographLandingPages.js');
const {
    STEPS,
    CONTROLS,
    wizardUrl,
    backButton,
    expectWizardOpen,
    expectStep,
    gotoStep,
    continueTo,
    continueUntil,
    openReview,
    checkingOverlay,
    confirmSubmit,
    submitButton,
    saveForLater,
    fillRichText,
    stepSaveCarrying,
} = require('../pages/SubmissionWizardPages.js');

const PRESS = 'publicknowledge';
/** The seeded press has two languages, so its public and wizard addresses carry one. */
const PRESS_EN = 'publicknowledge/en';
const MANAGER = 'manager.maya';
const AUTHOR = 'author.alex';
const SERIES_EDITOR = 'sectioneditor.ana';
/** The seeded accounts' names, as the Activity Log's "User" column shows them. */
const MANAGER_NAME = 'Maya Manager';
const SERIES_EDITOR_NAME = 'Ana Section Editor';
/** A published book that skipped review and stands in Production. */
const PUBLISHED = {decisions: ['skipExternalReview', 'sendToProduction'], published: true};
/** A draft that lacks nothing but its author's "Submit". */
const DRAFT = {submitted: false, files: [{file: 'article.pdf'}]};
const DATASET = 'Ocean temperature records 2024 https://doi.org/10.1234/data';
/** A name for a list of datasets ("Data", "Data Citations", "Datasets"), never "Metadata" or "Data Availability Statement". */
const DATASET_WORDS = /^\s*data\s*$|data citation|dataset/i;

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u42${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** Seed a scratch press with a manager and an author, any further accounts (`more`) and any context keys. */
async function seedPress(ompApi, tag, {more = [], ...context} = {}) {
    const manager = `${tag}mg`;
    const author = `${tag}au`;
    await ompApi.createContext({
        tag,
        users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author']), ...more],
        ...context,
    });
    return {manager, author};
}

/** A page as `username`, with a browser-dialog recorder and the workflow frame of `contextPath`. */
async function pageAs(asUser, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    return {page, dialogs: recordBrowserDialogs(page), frame: new WorkflowPage(page, contextPath)};
}

/** Open a monograph's workflow (editorial, or the Author's view) and its "References" page. */
async function openReferences({page, frame}, submissionId, {author = false} = {}) {
    await (author ? frame.gotoAuthor(submissionId) : frame.gotoEditorial(submissionId));
    const refs = new ReferencesPage(page, frame);
    await refs.open();
    return refs;
}

/** Open a draft's wizard by its address; it stands on `step`. */
async function openDraft(page, contextPath, submissionId, step = STEPS.details) {
    await page.goto(wizardUrl(contextPath, submissionId));
    await expectWizardOpen(page);
    await expectStep(page, step);
    return new WizardCitations(page);
}

/** The open step's section headings, top to bottom (proposed shared: `WizardCitations.stepSections()`). */
function stepSections(page) {
    return page.locator('.pkpSteps').getByRole('heading', {level: 2});
}

/** "Continue" on each step from the open one until "Review", its check over. */
async function continueToReview(page) {
    await continueUntil(page, STEPS.editors);
    await openReview(page);
}

/**
 * Press what leaves "Details" and wait until the step's save, or each of its
 * saves, has answered: the wizard sends them up to half a second after the
 * press. `texts` are words only that save carries, one per save.
 */
async function savedBy(page, texts, press) {
    const saves = Promise.all(texts.map((text) => stepSaveCarrying(page, text)));
    await Promise.all([saves, press()]);
}

/** The open workflow's Activity Log, as each line's "User" and "Event"; the window closed again. */
async function activityLines({page, frame}) {
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return lines;
}

/** The events logged under one person's name. */
const eventsBy = (lines, name) => lines.filter((line) => line.user === name).map((line) => line.event);

/** Answer example.org's addresses with a stub in the page's own context. */
async function stubExampleOrg(page) {
    await page.context().route(/^https:\/\/example\.org\//, (route) =>
        route.fulfill({status: 200, contentType: 'text/html', body: '<html><head><title>stub</title></head><body>stub</body></html>'})
    );
}

test.describe('citations and references', () => {
    test('S1: maintain the reference list', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const spare = `${tag}x`;
        const {manager: scratchManager, author} = await seedPress(ompApi, tag, {
            more: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const title = `Submission ${tag}`;
        const [{submissionId}, control] = await Promise.all([
            ompApi.createSubmission({tag, context: PRESS, submitter: author, title}),
            ompApi.createSubmission({tag: `${tag}c`, context: tag, submitter: spare, title: `Control ${tag}`}),
        ]);

        const manager = await pageAs(asUser, MANAGER, PRESS);
        const {frame} = manager;
        const refs = await openReferences(manager, submissionId);

        // "References": the heading, the box, empty (the control) and with
        // no required mark, its help text, and "Save" (Rule 3).
        await expect(frame.heading()).toHaveText('Publication: References');
        await expect(refs.labelledBox()).toBeVisible();
        await refs.expectLines([]);
        await expect(refs.requiredMark()).toHaveCount(0);
        await expect(refs.help()).toBeVisible();
        await expect(refs.saveButton()).toBeEnabled();

        // Several lines at once: "Saving", then "Saved"; the box shows the
        // list as stored (Rule 4).
        await refs.fill([
            'Alpha  study  2020',
            '',
            '  Beta trial 2021  ',
            'Gamma report 2022',
            'Beta trial 2021',
            'Delta notes C:\\data',
        ]);
        await refs.save({readSaving: true});
        await refs.expectLines([
            'Alpha study 2020',
            'Beta trial 2021',
            'Gamma report 2022',
            'Beta trial 2021',
            'Delta notes C:data',
        ]);

        // Change, move, remove and add: the list as edited, still there
        // after another page (Rule 5).
        const FOUR = ['Gamma report 2022', 'Alpha study 2020, revised', 'Beta trial 2021', 'Epsilon note 2024'];
        await refs.fill(FOUR);
        await refs.save();
        await refs.leaveAndReopen();
        await refs.expectLines(FOUR);

        // A "Save" with nothing changed (Rule 4).
        await refs.save();
        await refs.expectLines(FOUR);

        // Text typed and not saved: gone after another page, and after the
        // workflow screen is closed, without a question (Fields &
        // validation, last paragraph).
        await refs.typeLastLine('Zeta draft 2025');
        await refs.leaveAndReopen();
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.expectLines(FOUR);
        await refs.typeLastLine('Zeta draft 2025');
        await frame.close();
        await expectNothingAsked(manager.page, manager.dialogs);
        await openReferences(manager, submissionId);
        await refs.expectLines(FOUR);

        // The Author's read-only page: the same box and list, "Save" grayed
        // out, before and after typing (Rule 7); the control: the manager's
        // "Save" above, read the same way.
        const own = await openReferences(await pageAs(asUser, author, PRESS), submissionId, {author: true});
        await own.expectLines(FOUR);
        await expect(own.saveButton()).toBeDisabled();
        await own.typeLastLine('Zeta draft 2025');
        await expect(own.saveButton()).toBeDisabled();

        // Emptying the box: no confirmation, "Saved", and the list is gone
        // (Rule 5).
        await openReferences(manager, submissionId);
        await refs.expectLines(FOUR);
        await refs.fill([]);
        await refs.save();
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.leaveAndReopen();
        await refs.expectLines([]);

        // The Activity Log: under the manager's name the four presses of
        // "Save" and nothing else, each line the bare sentence, so none says
        // what changed (Side effects bullet 1).
        expect(eventsBy(await activityLines(manager), MANAGER_NAME)).toEqual(Array(4).fill(TEXT.logEvent));

        // No email about the references: the submitter's address holds
        // nothing, and the manager's nothing about this monograph, once the
        // control mail, a "Notify" on the scratch press, has arrived (Side
        // effects bullet 2).
        const scratch = await (await asUser(scratchManager)).newPage();
        const participants = new ParticipantsPanel(scratch, tag);
        await participants.goto(control.submissionId);
        const notify = await participants.openNotify('Xena Spare');
        await notify.typeMessage(`Control message ${tag}.`);
        await notify.send();
        const afterControl = {to: mailOf(spare), contains: `Control message ${tag}.`};
        await pkpMail.expectNone({to: mailOf(author), afterControl});
        await pkpMail.expectNone({to: mailOf(MANAGER), contains: title, afterControl});
    });

    test('S2: type references while submitting', {tag: '@smoke'}, async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const own = {context: PRESS, submitter: AUTHOR, ...DRAFT};
        const [first, second] = await Promise.all([
            ompApi.createSubmission({...own, tag: `${tag}a`, title: `Submission ${tag}a`}),
            ompApi.createSubmission({
                ...own,
                tag: `${tag}b`,
                title: `Submission ${tag}b`,
                participants: [{username: SERIES_EDITOR, role: 'sectionEditor'}],
            }),
        ]);

        /** The first submission: the Author's walk, then the manager's list. */
        const firstSubmission = async () => {
            const page = await (await asUser(AUTHOR)).newPage();
            const wizard = await openDraft(page, PRESS_EN, first.submissionId);

            // The "Details" step: the References box after the title,
            // keywords and abstract, its help text, no required mark (the
            // title's is the control), no "Back" (Rule 8; Fields).
            await wizard.expectStepFields(['Title', 'Keywords', 'Abstract', 'References']);
            await expect(wizard.stepFieldLabels().filter({hasText: 'Title'})).toContainText('Required');
            await expect(wizard.referencesRequiredMark()).toHaveCount(0);
            await expect(wizard.referencesHelp()).toBeVisible();
            await wizard.expectLines([]);
            await expect(backButton(page)).toHaveCount(0);

            // An empty box on "Review" ("Back" is there on the next step).
            await continueTo(page, STEPS.files);
            await expect(backButton(page)).toBeVisible();
            await continueToReview(page);
            await wizard.expectReviewReferences([]);

            // A repeated line, saved by "Continue" and kept on "Review"
            // (Rules 4, 8).
            const three = ['Beta trial 2021', 'Alpha study 2020', 'Beta trial 2021'];
            await gotoStep(page, STEPS.details);
            await wizard.fill(three);
            await savedBy(page, ['Alpha study 2020'], () => continueTo(page, STEPS.files));
            await continueToReview(page);
            await wizard.expectReviewReferences(three);

            // "Save for Later" saves the step too; the draft opens again on
            // "Review", the furthest step it had reached (Rule 8).
            await gotoStep(page, STEPS.details);
            await wizard.typeLastLine('Delta paper 2023');
            await savedBy(page, ['Delta paper 2023'], () => saveForLater(page));
            await openDraft(page, PRESS_EN, first.submissionId, STEPS.review);
            await wizard.expectReviewReferences([...three, 'Delta paper 2023']);
            await expect(checkingOverlay(page)).toHaveCount(0, {timeout: 30_000});

            // The step rail to "Review": the tidied line there, the line as
            // typed still in the box; "Submit" (Rule 8).
            const untidy = [...three, 'Epsilon   note   2024'];
            const four = [...three, 'Epsilon note 2024'];
            await gotoStep(page, STEPS.details);
            await wizard.expectLines([...three, 'Delta paper 2023']);
            await wizard.fill(untidy);
            await savedBy(page, ['Epsilon   note   2024'], () => openReview(page, {viaRail: true}));
            await wizard.expectReviewReferences(four);
            await gotoStep(page, STEPS.details);
            await wizard.expectLines(untidy);
            await openReview(page, {viaRail: true});
            await wizard.expectReviewReferences(four);
            await confirmSubmit(page);

            // The Press Manager's list; the control: these four and no other
            // (Rules 1, 4, 5, 8).
            const refs = await openReferences(await pageAs(asUser, MANAGER, PRESS), first.submissionId);
            await refs.expectLines(four);
        };

        /** The second submission: the manager and the Series editor in its wizard, the Author's submit, the log. */
        const secondSubmission = async () => {
            // The Press Manager in the wizard, from the dashboard's row: the
            // abstract and the references changed together, then "Details"
            // left unchanged (Actors row 3).
            const manager = await pageAs(asUser, MANAGER, PRESS);
            const dashboard = new EditorialDashboardPage(manager.page, PRESS);
            const row = await dashboard.rowInView('active', `${tag}b`);
            await dashboard.completeSubmissionButton(row).click();
            await expectWizardOpen(manager.page);
            await expectStep(manager.page, STEPS.details);
            const managers = new WizardCitations(manager.page);
            await fillRichText(manager.page, CONTROLS.abstract, 'A study of tides.');
            await managers.fill(['Gamma report 2022']);
            await savedBy(manager.page, ['A study of tides.', 'Gamma report 2022'], () =>
                continueTo(manager.page, STEPS.files)
            );
            await gotoStep(manager.page, STEPS.details);
            await managers.expectLines(['Gamma report 2022']);
            await continueTo(manager.page, STEPS.files);

            // The assigned Series editor in the same wizard.
            const editorPage = await (await asUser(SERIES_EDITOR)).newPage();
            const editors = await openDraft(editorPage, PRESS_EN, second.submissionId);
            await editors.expectLines(['Gamma report 2022']);
            await editors.typeLastLine('Delta paper 2023');
            await savedBy(editorPage, ['Delta paper 2023'], () => continueTo(editorPage, STEPS.files));

            // The Author's "Review" and "Submit".
            const page = await (await asUser(AUTHOR)).newPage();
            const wizard = await openDraft(page, PRESS_EN, second.submissionId);
            await continueToReview(page);
            await wizard.expectReviewReferences(['Gamma report 2022', 'Delta paper 2023']);
            await confirmSubmit(page);

            // The Activity Log: two lines for the manager's one step with
            // both changed, none for the unchanged one, and one for the
            // Series editor (Side effects bullet 1).
            await manager.frame.gotoEditorial(second.submissionId);
            const lines = await activityLines(manager);
            expect(eventsBy(lines, MANAGER_NAME)).toEqual([TEXT.logEvent, TEXT.logEvent]);
            expect(eventsBy(lines, SERIES_EDITOR_NAME)).toEqual([TEXT.logEvent]);
        };

        await Promise.all([firstSubmission(), secondSubmission()]);
    });

    test('S3: read a published item\'s references', async ({asUser, ompApi, page: reader}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const TAGGED = [
            'Omicron review 2016, <em>Nature</em>',
            'Rho <span>study</span> of H<sub>2</sub>O 2017',
            '<script>var k2=1;</script>Script report 2018',
            'See <a href="https://example.org/one">one</a> and https://example.org/two',
        ];
        const seed = (suffix, citationsRaw) =>
            ompApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: PRESS,
                submitter: AUTHOR,
                title: `Submission ${tag}${suffix}`,
                ...(citationsRaw ? {citationsRaw} : {}),
                ...PUBLISHED,
            });
        const [first, none, addresses, tagged] = await Promise.all([
            seed('a', ['Zulu report 2019', 'Alpha study 2020 https://example.org/alpha']),
            seed('b', null),
            seed('c', [
                'Kappa survey 2018 https://example.org/kappa.',
                'Mu letter 2012 https://example.org/why? yes',
                'Quote study 2013 https://example.org/a"b',
                "Lambda note 2011 https://example.org/kilo's-page",
                'Nu report 2014 HTTPS://example.org/up',
                'Xi report 2015 https://exämple.org/x',
            ]),
            seed('d', TAGGED),
        ]);
        await stubExampleOrg(reader);
        const landing = landingReferences(reader);
        const linksOf = (n) => landing.paragraphs.nth(n).getByRole('link');

        // The "References" block, in list order (Rule 10), and the linked
        // address, opened in the same tab (Rule 10a).
        await reader.goto(bookUrl(PRESS_EN, first.submissionId));
        await expect(landing.heading).toBeVisible();
        await expect(landing.paragraphs).toHaveText(['Zulu report 2019', 'Alpha study 2020 https://example.org/alpha']);
        await expect(linksOf(0)).toHaveCount(0);
        await expect(linksOf(1)).toHaveText(['https://example.org/alpha']);
        await opensInSameTab(reader, linksOf(1), 'https://example.org/alpha');

        // The third item: each reference as written, and where its link
        // ends: before a full stop, after a question mark, at a double
        // quote, past an apostrophe; no link on the last two (Rule 10a).
        await reader.goto(bookUrl(PRESS_EN, addresses.submissionId));
        await expect(landing.paragraphs).toHaveText([
            'Kappa survey 2018 https://example.org/kappa.',
            'Mu letter 2012 https://example.org/why? yes',
            'Quote study 2013 https://example.org/a"b',
            "Lambda note 2011 https://example.org/kilo's-page",
            'Nu report 2014 HTTPS://example.org/up',
            'Xi report 2015 https://exämple.org/x',
        ]);
        await expect(linksOf(0)).toHaveText(['https://example.org/kappa']);
        await opensInSameTab(reader, linksOf(0), 'https://example.org/kappa');
        await opensInSameTab(reader, linksOf(1), 'https://example.org/why?');
        await opensInSameTab(reader, linksOf(2), 'https://example.org/a');
        await opensInSameTab(reader, linksOf(3), "https://example.org/kilo's-page");
        await expect(linksOf(4)).toHaveCount(0);
        await expect(linksOf(5)).toHaveCount(0);

        // HTML in a reference, and a reference's own link (Rule 10b).
        await reader.goto(bookUrl(PRESS_EN, tagged.submissionId));
        await expect(landing.paragraphs).toHaveText([
            'Omicron review 2016, Nature',
            'Rho study of H2O 2017',
            'Script report 2018',
            'See one and https://example.org/two',
        ]);
        await expectItalic(landing.paragraphs.nth(0).getByText('Nature', {exact: true}));
        await expectLowered(landing.paragraphs.nth(1).getByText('2', {exact: true}));
        await expect(linksOf(3)).toHaveText(['one']);
        await opensInSameTab(reader, linksOf(3), 'https://example.org/one');

        // The tags in the workflow, as typed (Rule 10b).
        const manager = await pageAs(asUser, MANAGER, PRESS);
        const refs = await openReferences(manager, tagged.submissionId);
        await refs.expectLines(TAGGED);

        // A reference added after publication: the warning above the box,
        // the third paragraph at the reader's next load (Rules 3, 10).
        await openReferences(manager, first.submissionId);
        await expectTopToBottom([refs.publishedWarning(), refs.box()]);
        await refs.typeLastLine('Beta trial 2021');
        await refs.save();
        await reader.goto(bookUrl(PRESS_EN, first.submissionId));
        await expect(landing.paragraphs).toHaveText([
            'Zulu report 2019',
            'Alpha study 2020 https://example.org/alpha',
            'Beta trial 2021',
        ]);

        // Control: no block on the page of the item without references, its
        // title there (Rule 10).
        await reader.goto(bookUrl(PRESS_EN, none.submissionId));
        await expect(reader.getByRole('heading', {name: `Submission ${tag}b`})).toBeVisible();
        await expect(landing.block).toHaveCount(0);
        await expect(reader.getByRole('heading', {name: 'References'})).toHaveCount(0);
    });

    test('S4: the press\'s References setting', async ({asUser, ompApi, page: reader}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const editor = `${tag}ed`;
        const productionEditor = `${tag}pe`;
        const {manager, author} = await seedPress(ompApi, tag, {
            more: [
                user(editor, 'Edda', 'Editor', ['editor']),
                user(productionEditor, 'Pru', 'Producer', ['productionEditor']),
            ],
        });
        const [published, draft] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}p`,
                context: tag,
                submitter: author,
                title: `Submission ${tag}p`,
                citationsRaw: 'Alpha study 2020',
                ...PUBLISHED,
            }),
            ompApi.createSubmission({tag: `${tag}d`, context: tag, submitter: author, title: `Submission ${tag}d`, ...DRAFT}),
        ]);

        const mgr = await pageAs(asUser, manager, tag);
        const settings = new ReferencesSettings(await (await asUser(manager)).newPage(), tag);
        const page = await (await asUser(author)).newPage();
        const ASKED = ['Title', 'Keywords', 'Abstract', 'References'];
        const NOT_ASKED = ['Title', 'Keywords', 'Abstract'];

        /** The published monograph's Publication area lists "References", or does not. */
        const expectEntry = async (listed) => {
            await mgr.frame.gotoEditorial(published.submissionId);
            const pages = await mgr.frame.publicationPages();
            expect(pages).toContain('Metadata');
            expect(pages.includes('References'), '"References" in the Publication area').toBe(listed);
        };

        // Control: before the first change the Author's box, with no
        // required mark, and the "References" entry (Rules 2, 8).
        await Promise.all([
            (async () => {
                const wizard = await openDraft(page, tag, draft.submissionId);
                await wizard.expectStepFields(ASKED);
                await expect(wizard.referencesRequiredMark()).toHaveCount(0);
            })(),
            expectEntry(true),
            (async () => {
                await settings.open();
                await settings.expectLevel('ask');
            })(),
        ]);

        // "Do not request…": no box for the Author, the page still listed
        // (Rule 2).
        await settings.saveLevel('doNotRequest');
        await Promise.all([
            (async () => (await openDraft(page, tag, draft.submissionId)).expectStepFields(NOT_ASKED))(),
            expectEntry(true),
        ]);

        // Switched off: no page and no box; the reader's block stays
        // (Rules 2, 10).
        await settings.saveLevel('off');
        await Promise.all([
            (async () => (await openDraft(page, tag, draft.submissionId)).expectStepFields(NOT_ASKED))(),
            expectEntry(false),
            (async () => {
                await reader.goto(bookUrl(tag, published.submissionId));
                await expect(landingReferences(reader).paragraphs).toHaveText(['Alpha study 2020']);
            })(),
        ]);

        // "Require…": the page is back with its list (Rule 2); the box is
        // marked required, and left empty it stops the submission on
        // "Review" (Rule 8).
        await settings.saveLevel('require');
        const refs = new ReferencesPage(mgr.page, mgr.frame);
        const wizard = new WizardCitations(page);
        await Promise.all([
            (async () => {
                await expectEntry(true);
                await refs.open();
                await refs.expectLines(['Alpha study 2020']);
            })(),
            (async () => {
                await openDraft(page, tag, draft.submissionId);
                await wizard.expectStepFields(ASKED);
                await expect(wizard.referencesRequiredMark()).toBeVisible();
                await expect(wizard.referencesError()).toHaveCount(0);
                await continueToReview(page);
            })(),
        ]);
        await wizard.expectReviewReferences([]);
        await expect(wizard.reviewWarnings()).toHaveText([TEXT.required]);
        await expectTopToBottom([
            wizard.reviewWarnings(),
            wizard.reviewItem().getByRole('heading', {name: 'References', exact: true}),
        ]);
        await expect(submitButton(page)).toBeDisabled();

        // The refused box: the message under it (Rule 8).
        await gotoStep(page, STEPS.details);
        await expect(wizard.referencesError()).toHaveText(TEXT.required);
        await expectTopToBottom([wizard.referencesBox(), wizard.referencesError()]);

        // The box filled: the submission completes, and the manager reads
        // the reference (Rule 8).
        await wizard.fill(['Gamma report 2022']);
        await savedBy(page, ['Gamma report 2022'], () => continueTo(page, STEPS.files));
        await continueToReview(page);
        await wizard.expectReviewReferences(['Gamma report 2022']);
        await expect(wizard.reviewWarnings()).toHaveCount(0);
        await confirmSubmit(page);
        await openReferences(mgr, draft.submissionId);
        await refs.expectLines(['Gamma report 2022']);

        // The workflow's page at "Require…": no required mark, and an empty
        // box is saved (Rule 5).
        await expect(refs.requiredMark()).toHaveCount(0);
        await refs.fill([]);
        await refs.save();
        await refs.expectLines([]);

        // An Editor, then a Production Editor, save the setting; it is
        // still chosen on a new load (Actors row 6).
        for (const [username, level] of /** @type {const} */ ([[editor, 'doNotRequest'], [productionEditor, 'ask']])) {
            const theirs = new ReferencesSettings(await (await asUser(username)).newPage(), tag);
            await theirs.open();
            await theirs.saveLevel(level);
            await theirs.open();
            await theirs.expectLevel(level);
        }
    });

    test('S5: no metadata lookup, a reference is its text alone', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const ALPHA = 'Alpha study 2020. https://doi.org/10.1234/abcd';
        const BETA = 'Beta trial 2021 doi:10.1234/efgh';
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}s`,
            citationsRaw: ALPHA,
        });

        // The "Metadata" settings: references switched on and asked for (the
        // control), and under "References" the box and its three choices and
        // no other control (Rule 6).
        const mgr = await pageAs(asUser, manager, tag);
        const settings = new ReferencesSettings(mgr.page, tag);
        await settings.open();
        await settings.expectLevel('ask');
        await settings.expectOnlyTheLevels();

        // The "References" page: the box with the reference whole, "Save",
        // and nothing else (Rules 3, 6).
        const refs = await openReferences(mgr, submissionId);
        await refs.expectLines([ALPHA]);
        await expectTopToBottom([mgr.frame.controlsLeft(), refs.box(), refs.saveButton()]);
        await refs.expectOnlyTheBox();

        // Another reference with a DOI: both as typed after a reload, with
        // nothing added (Rules 4, 6).
        await refs.typeLastLine(BETA);
        await refs.save();
        await mgr.page.reload();
        await mgr.frame.expectOpen(submissionId);
        await refs.open();
        await refs.expectLines([ALPHA, BETA]);
        await refs.expectOnlyTheBox();
    });

    test('S6: no list of datasets in the workflow, a dataset is a reference', async ({asUser, ompApi, page: reader}, testInfo) => {
        const tag = makeTag('s6', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}p`,
            ...PUBLISHED,
        });
        const landing = landingReferences(reader);

        // Control: before the "Save" the landing page, its title there, has
        // no "References" block (Rule 10).
        await reader.goto(bookUrl(tag, submissionId));
        await expect(reader.getByRole('heading', {name: `Submission ${tag}p`})).toBeVisible();
        await expect(landing.block).toHaveCount(0);

        // The "Metadata" settings: an item "References", none for data
        // citations (Rule 6).
        const mgr = await pageAs(asUser, manager, tag);
        const settings = new ReferencesSettings(mgr.page, tag);
        await settings.open();
        await expect(settings.itemNames().filter({hasText: /^\s*References\s*$/})).toHaveCount(1);
        await expect(settings.itemNames().filter({hasText: DATASET_WORDS})).toHaveCount(0);

        // The Publication area: "References", and no page for datasets
        // (Rule 6).
        await mgr.frame.gotoEditorial(submissionId);
        const pages = await mgr.frame.publicationPages();
        expect(pages).toContain('References');
        expect(pages.filter((name) => DATASET_WORDS.test(name))).toEqual([]);

        // A dataset among the references (Rules 4, 6).
        const refs = new ReferencesPage(mgr.page, mgr.frame);
        await refs.open();
        await refs.fill(['Alpha study 2020', DATASET]);
        await refs.save();
        await refs.expectLines(['Alpha study 2020', DATASET]);

        // The Reader's page: both, the dataset's address a link (Rules 6,
        // 10).
        await reader.reload();
        await expect(landing.paragraphs).toHaveText(['Alpha study 2020', DATASET]);
        const link = landing.paragraphs.nth(1).getByRole('link');
        await expect(link).toHaveText(['https://doi.org/10.1234/data']);
        await expect(link).toHaveAttribute('href', 'https://doi.org/10.1234/data');
    });

    test('S7: no list of datasets while submitting', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s7', testInfo);
        const languages = ['en', 'fr_CA'];
        const {manager, author} = await seedPress(ompApi, tag, {
            context: {supportedLocales: languages, supportedSubmissionLocales: languages, supportedFormLocales: languages},
        });
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}d`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}d`,
            locale: 'en',
            ...DRAFT,
        });

        // The "Details" step: the four fields and no list for datasets
        // (Rules 6, 8); the control: the References box with its help text.
        const page = await (await asUser(author)).newPage();
        const wizard = await openDraft(page, `${tag}/en`, submissionId);
        await wizard.expectStepFields(['Title', 'Keywords', 'Abstract', 'References']);
        await expect(wizard.referencesHelp()).toBeVisible();
        // The step's one list is a press's "Chapters", which the same read
        // finds: the control of there being no other.
        await expect(stepSections(page)).toHaveText(['Submission Details', 'Chapters']);
        await expect(wizard.stepLists()).toHaveCount(1);
        await expect(wizard.stepLists()).toContainText('No Items');

        // A dataset typed as a reference.
        await wizard.fill(['Alpha study 2020', DATASET]);
        await savedBy(page, ['Ocean temperature records 2024'], () => continueTo(page, STEPS.files));
        await continueToReview(page);

        // On "Review": the two lines in the English section and no dataset
        // apart from them, no "References" in the French one (Rules 6, 8).
        await wizard.expectReviewReferences(['Alpha study 2020', DATASET], 'Details (English)');
        await expect(wizard.reviewItemNames('Details (English)')).toHaveText(['Title', 'Keywords', 'Abstract', 'References']);
        await expect(wizard.reviewItemNames('Details (French (Canada))')).toHaveText(['Title', 'Keywords', 'Abstract']);
        await confirmSubmit(page);

        // The Press Manager's list (Rules 1, 8).
        const refs = await openReferences(await pageAs(asUser, manager, tag), submissionId);
        await refs.expectLines(['Alpha study 2020', DATASET]);
    });

    test('S8: a new version copies the references', async ({asUser, ompApi, page: reader}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const OLD = ['Alpha study 2020', 'Beta trial 2021'];
        const NEW = ['Alpha study 2020', 'Gamma report 2022'];
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: author,
            title: `Submission ${tag}p`,
            citationsRaw: OLD,
            ...PUBLISHED,
        });

        // The new version holds the copies, in their order (Rule 9). Its
        // question, answered "No" first, is the control of "nothing is
        // asked" below and in S1, read the same way.
        const page = await (await asUser(manager)).newPage();
        const dialogs = recordBrowserDialogs(page);
        const screen = new PublishScreen(page, tag);
        const refs = await openReferences({page, frame: screen}, submissionId);
        const question = await screen.openVersionDialog();
        await expect(questionWindow(page)).toHaveCount(1);
        await screen.declineVersionDialog(question);
        await screen.addVersion(2);
        await refs.open();
        await refs.expectLines(OLD);

        // Another version chosen with text not saved: nothing asked, and the
        // line is in neither version's box (Rule 1; Fields & validation,
        // last paragraph).
        await refs.typeLastLine('Zeta draft 2025');
        await refs.chooseVersion(1);
        await expectNothingAsked(page, dialogs);
        await refs.expectLines(OLD);
        await refs.chooseVersion(2);
        await refs.expectLines(OLD);

        // Changes on the new version; readers still see version 1's list
        // (Rules 1, 5, 9, 10).
        await refs.fill(NEW);
        await refs.save();
        await refs.expectLines(NEW);
        const book = new MonographLandingPage(reader, tag);
        const landing = landingReferences(reader);
        await reader.goto(bookUrl(tag, submissionId));
        await expect(landing.paragraphs).toHaveText(OLD);

        // Version 2 published with text not saved: the window does not
        // mention it, and the published list lacks it (Rule 10; Fields &
        // validation, last paragraph).
        await refs.typeLastLine('Zeta draft 2025');
        await screen.pressPublish();
        await screen.expectConfirmation();
        await expect(screen.publishWindow()).not.toContainText('Zeta');
        await screen.confirmPublishing();
        await screen.expectPublicationStatus('Published');
        await reader.reload();
        await expect(landing.paragraphs).toHaveText(NEW);

        // Control: version 1 keeps its list, in the workflow and on its own
        // page (Rules 1, 9).
        await refs.chooseVersion(1);
        await refs.expectLines(OLD);
        await expect(book.versionLinks()).toHaveCount(1);
        await book.follow(book.versionLinks(), /\/catalog\/book\/\d+\/version\/\d+$/);
        await expect(landing.paragraphs).toHaveText(OLD);
    });

    test('S9: what a Reviewer sees', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);

        /** One press and its review: the Reviewer's window and first step, then the manager's list. */
        const walk = async (path, defaultReviewMode) => {
            const reviewer = `${path}rv`;
            const title = `Submission ${path}s`;
            const abstract = `A study of tides ${path}.`;
            const {manager, author} = await seedPress(ompApi, path, {
                more: [user(reviewer, 'Rita', 'Reviewer', ['externalReviewer'])],
                review: {defaultReviewMode},
            });
            const {submissionId} = await ompApi.createSubmission({
                tag: `${path}s`,
                context: path,
                submitter: author,
                title,
                abstract,
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [{username: reviewer, status: 'accepted'}]}],
                citationsRaw: 'Alpha study 2020',
            });

            // "View All Submission Details" on the first step: the title and
            // the abstract, no reference (Rule 11; Actors row 5).
            const page = await (await asUser(reviewer)).newPage();
            const list = new ReviewerAssignmentsPage(page, path);
            await list.goto('actionRequired');
            await list.openWizard(list.row(title), 'Finish review');
            const wizard = new ReviewWizardPage(page, path);
            await wizard.expectOpen();
            await wizard.selectStep(1);
            const details = await wizard.openSubmissionDetails();
            await expect(details).toContainText(title, {timeout: 30_000});
            await expect(details).toContainText(abstract);
            await expect(details).not.toContainText('References');
            await expect(details).not.toContainText('Alpha study 2020');
            await wizard.closeDialog(details);

            // The step itself, its abstract there, shows none either.
            await expect(wizard.tabPanel(1)).toContainText(abstract);
            await expect(page.locator('body')).not.toContainText('Alpha study 2020');
            await expect(wizard.tabPanel(1)).not.toContainText('References');

            // Control: the manager's "References" page holds it (Rules 1, 3).
            const refs = await openReferences(await pageAs(asUser, manager, path), submissionId);
            await refs.expectLines(['Alpha study 2020']);
        };

        // The disclosed-author review and the anonymous one, side by side.
        await Promise.all([walk(`${tag}a`, 'anonymous'), walk(`${tag}b`, 'doubleAnonymous')]);
    });
});
