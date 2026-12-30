// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U42-citations-and-references.spec.js
 *
 * Citations & references — the OPS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a preprint server (S1–S8), in the
 * preprint server's own words: the Publication area is the "Preprint" group
 * and its page is headed "Preprint: References"; the Preprint Server Manager
 * takes the Journal Manager's part and a Moderator the Section Editor's; the
 * published item is a posted preprint, read on its preprint page; a version
 * is posted with "Post"; a draft's file is its galley, and the wizard's
 * steps are "Details", "Upload Files", "Contributors", "For Readers" (whose
 * required relation status is answered on the way) and "Review". S9 is
 * {OJS OMP}: a preprint server has no review stage, so it has no test here.
 * The {OJS OMP} bullets of S1 (the Author's read-only page) and S4 (an
 * Editor and a Production Editor) do not run here either.
 * Spec: lines/stable-3_5_0/docs/specs/U42-citations-and-references.md
 *
 * Deliberately NOT covered, by register ID (a 🐞 is never asserted as the
 * contract; the spec's Coverage section is the record of everything else
 * left out): A24, A30, A32.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S2 and S3 run on publicknowledge on their own scratch
 * preprints (a unique tag, M5). S1, whose Given names the seeded server too,
 * runs on a scratch one: the seeded server's section stores no abstract word
 * limit, so its "Title & Abstract", which S1 passes three times, opens under
 * an "Error" window on this version (U49's suite does the same); its mailbox
 * read is then scoped to throwaway addresses (A8). S4–S8 run on scratch
 * servers with throwaway accounts, as footnote s says. S4 changes the
 * References setting on the Settings screen because that screen is what the
 * scenario tests. A link of a posted preprint's page is pressed with
 * example.org stubbed in the page's own context, and only the address it
 * opens is read.
 *
 * Every absence is read settled and paired with a positive control taken
 * the same way (M4, M6). Waits are web-first or bounded by the screen's own
 * API answer (A5). Everything runs in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    CITATIONS_TEXT: TEXT,
    ReferencesPage,
    ReferencesSettings,
    WizardCitations,
    expectItalic,
    expectLowered,
    expectNothingAsked,
    expectTopToBottom,
    landingReferences,
    opensInSameTab,
    questionWindow,
} = require('../../../../shared/playwright/pages/CitationsPages.js');
const {
    confirmPost,
    createNewVersion,
    expectVersionHead,
    openNewVersionDialog,
    openPostWindow,
    preprintVersionsList,
} = require('../pages/PublicationPages.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {
    CONTROLS,
    STEPS,
    backButton,
    checkingOverlay,
    confirmSubmit,
    continueTo,
    expectStep,
    expectWizardOpen,
    fillRichText,
    gotoStep,
    openReview,
    saveForLater,
    savedShown,
    setRelationStatus,
    stepSaveCarrying,
    submitButton,
    walkToReview,
    wizardUrl,
} = require('../pages/SubmissionWizardPages.js');

const SERVER = 'publicknowledge';
/** A preprint server enrols no editor: the Preprint Server Manager takes the Journal Manager's part. */
const MANAGER = 'manager.maya';
const AUTHOR = 'author.alex';
const MODERATOR = 'sectioneditor.ana';
/** The seeded accounts' names, as the Activity Log's "User" column shows them. */
const MANAGER_NAME = 'Maya Manager';
const MODERATOR_NAME = 'Ana Section Editor';

/** A draft's file: its galley. */
const DRAFT_FILE = {galleys: [{label: 'PDF', file: 'preprint.pdf'}]};
/** A scratch server's section, with an abstract word limit stored (0: none), without which "Title & Abstract" opens under an "Error" window. */
const SECTIONS = [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}];

/** The pages of a manager's "Preprint" group (U24, Rule 10): "References", and none for datasets. */
const PREPRINT_PAGES = [
    'Title & Abstract',
    'Contributors',
    'Metadata',
    'References',
    'Galleys',
    'Permissions & Disclosure',
    'Preprint entry',
];

const PRODUCTION_KEY = 'workflow_5';
const DISCUSSION = 'Discussion (Production)';
const DATASET = 'Ocean temperature records 2024 https://doi.org/10.1234/data';

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u42${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** A scratch preprint server at the path `tag` with a manager and an Author, the accounts of `more` and any context keys. */
async function scratchServer(opsApi, tag, {more = [], ...extra} = {}) {
    const manager = `${tag}mg`;
    const author = `${tag}au`;
    await opsApi.createContext({
        tag,
        sections: SECTIONS,
        users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author']), ...more],
        ...extra,
    });
    return {manager, author};
}

/** A page as `username`, with a browser-dialog recorder and the workflow frame of `contextPath` (the "Preprint" group). */
async function pageAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    return {
        page,
        dialogs: recordBrowserDialogs(page),
        frame: new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}}),
    };
}

/** Open a preprint's workflow and its "References" page. */
async function openReferences({page, frame}, submissionId) {
    await frame.gotoEditorial(submissionId);
    const refs = new ReferencesPage(page, frame);
    await refs.open();
    return refs;
}

/** Open a preprint's workflow with the pages of its "Preprint" group listed. */
async function openPreprintArea({frame}, submissionId) {
    await frame.gotoEditorial(submissionId);
    await frame.revealPublicationEntry('Title & Abstract');
}

/** Open an unfinished submission by its address: the wizard stands on `step`. */
async function openDraft(page, contextPath, submissionId, step = STEPS.details) {
    await page.goto(wizardUrl(contextPath, submissionId));
    await expectWizardOpen(page);
    await expectStep(page, step);
    await expect(checkingOverlay(page)).toHaveCount(0, {timeout: 30_000});
}

/** A posted preprint's page. */
const preprintUrl = (contextPath, submissionId) => `/index.php/${contextPath}/preprint/view/${submissionId}`;

/** Open a posted preprint's page, its title drawn, and return its "References" block. */
async function openPreprint(page, contextPath, submissionId, title) {
    await page.goto(preprintUrl(contextPath, submissionId));
    await expect(page.getByRole('heading', {level: 1, name: title, exact: true})).toBeVisible({timeout: 30_000});
    return landingReferences(page);
}

/** The open workflow's Activity Log: the names under "User" of its "Submission metadata updated" lines, and every line's event. */
async function readHistory({page, frame}) {
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return {
        updatedBy: lines.filter((line) => line.event === TEXT.logEvent).map((line) => line.user),
        events: lines.map((line) => line.event),
    };
}

test.describe('citations and references (U42) — OPS', () => {
    test('S1: maintain the reference list', {tag: '@smoke'}, async ({asUser, opsApi, pkpMail, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const spare = `${tag}x`;
        const {manager: managerName, author} = await scratchServer(opsApi, tag, {
            more: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const [{submissionId}, control] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}s`, context: tag, submitter: author, title: `Preprint ${tag}s`}),
            opsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: spare, title: `Preprint ${tag}c`}),
        ]);

        const manager = await pageAs(asUser, appContext, managerName, tag);
        const {frame} = manager;
        const refs = await openReferences(manager, submissionId);

        // "References": the heading, the box, empty (the control) and with
        // no required mark, its help text, and "Save" (Rule 3).
        await expect(frame.heading()).toHaveText('Preprint: References');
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
        // validation, last paragraph). S8 reads a question that does come.
        await refs.typeLastLine('Zeta draft 2025');
        await frame.selectPage('Title & Abstract');
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.open();
        await refs.expectLines(FOUR);
        await refs.typeLastLine('Zeta draft 2025');
        await frame.close();
        await expectNothingAsked(manager.page, manager.dialogs);
        await openReferences(manager, submissionId);
        await refs.expectLines(FOUR);

        // (The Author's read-only page is a journal's and a press's.)

        // Emptying the box: no confirmation, "Saved", and the list is gone
        // (Rule 5).
        await refs.fill([]);
        await refs.save();
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.leaveAndReopen();
        await refs.expectLines([]);

        // The Activity Log: one line for each of the four presses of
        // "Save", none of them saying what changed: no line names a
        // reference (Side effects bullet 1).
        const log = await readHistory(manager);
        expect(log.updatedBy.filter((name) => name === 'Mona Manager')).toHaveLength(4);
        expect(log.events.filter((event) => /alpha|beta|gamma|delta|epsilon|zeta|reference/i.test(event))).toEqual([]);

        // No email about the references: the submitter's address holds
        // nothing, once the manager's "Notify" to the spare, sent the same
        // way, has arrived (Side effects bullet 2).
        const panel = new ParticipantsPanel(manager.page, tag, {appContext});
        await panel.goto(control.submissionId, {menuKey: PRODUCTION_KEY});
        const notify = await panel.openNotify('Xena Spare');
        await notify.chooseTemplate(DISCUSSION);
        await notify.typeMessage(`Control ${tag}`);
        await notify.send();
        await pkpMail.expectNone({to: mailOf(author), afterControl: {to: mailOf(spare), contains: `Control ${tag}`}});
    });

    test('S2: type references while submitting', {tag: '@smoke'}, async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const draft = (part, extra = {}) =>
            opsApi.createSubmission({
                tag: `${tag}${part}`,
                context: SERVER,
                submitter: AUTHOR,
                title: `Preprint ${tag}${part}`,
                submitted: false,
                ...DRAFT_FILE,
                ...extra,
            });
        const [first, second] = await Promise.all([
            draft('a'),
            draft('b', {participants: [{username: MODERATOR, role: 'sectionEditor'}]}),
        ]);

        /** The Author's walk through the first submission, then the manager's list of it. */
        const firstSubmission = async () => {
            const {page} = await pageAs(asUser, appContext, AUTHOR, SERVER);
            const cit = new WizardCitations(page);
            await openDraft(page, SERVER, first.submissionId);

            // The "Details" step: after the title, keywords and abstract the
            // References box, with its help text and no required mark (the
            // title's is the same read's control); no "Back" on the first
            // step, the next one having it (Rule 8; Fields & validation).
            await cit.expectStepFields(['Title', 'Keywords', 'Abstract', 'References']);
            await expect(cit.stepFieldLabels().first()).toContainText('Required');
            await expect(cit.referencesHelp()).toBeVisible();
            await expect(cit.referencesRequiredMark()).toHaveCount(0);
            await cit.expectLines([]);
            await expect(backButton(page)).toHaveCount(0);
            await continueTo(page, STEPS.files);
            await expect(backButton(page)).toBeVisible();
            await gotoStep(page, STEPS.details);

            // An empty box on "Review": "None provided" (Rule 8).
            await walkToReview(page);
            await cit.expectReviewReferences([]);

            // A repeated line, saved by "Continue"; "Review" lists the
            // three, the repeat kept (Rules 4, 8).
            const THREE = ['Beta trial 2021', 'Alpha study 2020', 'Beta trial 2021'];
            await gotoStep(page, STEPS.details);
            await cit.fill(THREE);
            const saved = stepSaveCarrying(page, 'Alpha study 2020');
            await continueTo(page, STEPS.files);
            await saved;
            await continueTo(page, STEPS.contributors);
            await continueTo(page, STEPS.readers);
            await setRelationStatus(page);
            await openReview(page);
            await cit.expectReviewReferences(THREE);

            // "Save for Later" with a fourth line; opened again, the wizard
            // stands on "Review" with the four (Rule 8).
            await gotoStep(page, STEPS.details);
            await cit.typeLastLine('Delta paper 2023');
            await saveForLater(page);
            await openDraft(page, SERVER, first.submissionId, STEPS.review);
            await cit.expectReviewReferences([...THREE, 'Delta paper 2023']);

            // The step rail to "Review": the line typed with three spaces
            // is listed with single ones (read on the raw text, which the
            // page's own drawing would fold), while the box keeps it as
            // typed; submitted (Rule 8).
            const TYPED = [...THREE, 'Epsilon   note   2024'];
            const FOUR = [...THREE, 'Epsilon note 2024'];
            await gotoStep(page, STEPS.details);
            await cit.fill(TYPED);
            await openReview(page, {viaRail: true});
            await cit.expectReviewReferences(FOUR);
            await expect
                .poll(() => cit.reviewEntries().last().evaluate((el) => (el.textContent || '').trim()), {timeout: 30_000})
                .toBe('Epsilon note 2024');
            await gotoStep(page, STEPS.details);
            await cit.expectLines(TYPED);
            await openReview(page, {viaRail: true});
            await confirmSubmit(page);

            // The manager's list: the four lines and no other, so neither
            // the empty box nor the replaced line left one (Rules 1, 4, 5,
            // 8; the control).
            const refs = await openReferences(await pageAs(asUser, appContext, MANAGER, SERVER), first.submissionId);
            await refs.expectLines(FOUR);
        };

        /** The second submission: the manager, the Moderator and the Author in its wizard, then its Activity Log. */
        const secondSubmission = async () => {
            // The manager, from the row's "Complete submission": the abstract
            // and the references, both saved by "Continue" before the
            // wizard's own timer; then "Continue" with nothing changed.
            const manager = await pageAs(asUser, appContext, MANAGER, SERVER);
            const dash = new EditorialDashboardPage(manager.page, SERVER);
            await dash.gotoView('active');
            await dash.completeSubmissionButton(await dash.findRowByTag(`${tag}b`)).click();
            await expectWizardOpen(manager.page);
            await expectStep(manager.page, STEPS.details);
            const managerCit = new WizardCitations(manager.page);
            await managerCit.expectLines([]);
            await fillRichText(manager.page, CONTROLS.abstract, 'A study of tides.');
            await managerCit.fill('Gamma report 2022');
            const bothSaved = Promise.all([
                stepSaveCarrying(manager.page, 'A study of tides.'),
                stepSaveCarrying(manager.page, 'Gamma report 2022'),
            ]);
            await continueTo(manager.page, STEPS.files);
            await bothSaved;
            await savedShown(manager.page);
            await gotoStep(manager.page, STEPS.details);
            await managerCit.expectLines(['Gamma report 2022']);
            await continueTo(manager.page, STEPS.files);

            // The assigned Moderator, in the same wizard: the manager's line
            // is there; a second one, saved by "Continue" (Actors row 3).
            const moderator = await pageAs(asUser, appContext, MODERATOR, SERVER);
            await openDraft(moderator.page, SERVER, second.submissionId);
            const moderatorCit = new WizardCitations(moderator.page);
            await moderatorCit.expectLines(['Gamma report 2022']);
            await moderatorCit.typeLastLine('Delta paper 2023');
            const moderatorSaved = stepSaveCarrying(moderator.page, 'Delta paper 2023');
            await continueTo(moderator.page, STEPS.files);
            await moderatorSaved;
            await savedShown(moderator.page);

            // The Author completes it: "Review" lists both lines.
            const author = await pageAs(asUser, appContext, AUTHOR, SERVER);
            await openDraft(author.page, SERVER, second.submissionId);
            await walkToReview(author.page);
            await new WizardCitations(author.page).expectReviewReferences(['Gamma report 2022', 'Delta paper 2023']);
            await confirmSubmit(author.page);

            // The Activity Log: two lines under the manager's name, the
            // abstract's and the references', none for the unchanged
            // "Continue", and one under the Moderator's (Side effects
            // bullet 1). The manager's wizard stayed open all along, so a
            // late save of it would be in the read.
            const reader = await pageAs(asUser, appContext, MANAGER, SERVER);
            await reader.frame.gotoEditorial(second.submissionId);
            const {updatedBy} = await readHistory(reader);
            expect(updatedBy.filter((name) => name === MANAGER_NAME)).toHaveLength(2);
            expect(updatedBy.filter((name) => name === MODERATOR_NAME)).toHaveLength(1);
        };

        await Promise.all([firstSubmission(), secondSubmission()]);
    });

    test('S3: read a published item\'s references', async ({asUser, opsApi, page, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const ADDRESSES = [
            'Kappa survey 2018 https://example.org/kappa.',
            'Mu letter 2012 https://example.org/why? yes',
            'Quote study 2013 https://example.org/a"b',
            "Lambda note 2011 https://example.org/kilo's-page",
            'Nu report 2014 HTTPS://example.org/up',
            'Xi report 2015 https://exämple.org/x',
        ];
        const HTML = [
            'Omicron review 2016, <em>Nature</em>',
            'Rho <span>study</span> of H<sub>2</sub>O 2017',
            '<script>var k2=1;</script>Script report 2018',
            'See <a href="https://example.org/one">one</a> and https://example.org/two',
        ];
        const posted = (part, extra = {}) =>
            opsApi.createSubmission({
                tag: `${tag}${part}`,
                context: SERVER,
                submitter: AUTHOR,
                title: `Preprint ${tag}${part}`,
                published: true,
                ...extra,
            });
        const TWO = ['Zulu report 2019', 'Alpha study 2020 https://example.org/alpha'];
        const [first, bare, addresses, html] = await Promise.all([
            posted('a', {citationsRaw: TWO}),
            posted('b'),
            posted('c', {citationsRaw: ADDRESSES}),
            posted('d', {citationsRaw: HTML}),
        ]);
        await page.context().route('https://example.org/**', (route) =>
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><body>example.org stub</body></html>'})
        );

        // The "References" block: the two, one paragraph each, in list
        // order; the address is a link that opens in the same tab (Rules
        // 10, 10a).
        let block = await openPreprint(page, SERVER, first.submissionId, `Preprint ${tag}a`);
        await expect(block.heading).toBeVisible();
        await expect(block.paragraphs).toHaveText(TWO);
        await expect(block.block.getByRole('link')).toHaveText(['https://example.org/alpha']);
        await opensInSameTab(page, block.block.getByRole('link'), 'https://example.org/alpha');

        // The third item: every reference as written; the links end before
        // a full stop, take a question mark in, are cut at a double quote
        // and hold an apostrophe; the last two references have no link
        // (Rule 10a).
        block = await openPreprint(page, SERVER, addresses.submissionId, `Preprint ${tag}c`);
        await expect(block.paragraphs).toHaveText(ADDRESSES);
        for (const [n, shown, opened] of /** @type {Array<[number, string, string]>} */ ([
            [0, 'https://example.org/kappa', 'https://example.org/kappa'],
            [1, 'https://example.org/why?', 'https://example.org/why?'],
            [2, 'https://example.org/a"b', 'https://example.org/a'],
            [3, "https://example.org/kilo's-page", "https://example.org/kilo's-page"],
        ])) {
            const link = block.paragraphs.nth(n).getByRole('link');
            await expect(link).toHaveText([shown]);
            await opensInSameTab(page, link, opened);
        }
        await expect(block.paragraphs).toHaveText(ADDRESSES);
        await expect(block.paragraphs.nth(4).getByRole('link')).toHaveCount(0);
        await expect(block.paragraphs.nth(5).getByRole('link')).toHaveCount(0);

        // The fourth item: HTML in a reference works or is left out, and a
        // reference that holds its own link gets no other (Rule 10b).
        block = await openPreprint(page, SERVER, html.submissionId, `Preprint ${tag}d`);
        await expect(block.paragraphs).toHaveText([
            'Omicron review 2016, Nature',
            'Rho study of H2O 2017',
            'Script report 2018',
            'See one and https://example.org/two',
        ]);
        await expect(block.paragraphs.nth(0).locator('em')).toHaveText('Nature');
        await expectItalic(block.paragraphs.nth(0).locator('em'));
        await expect(block.paragraphs.nth(1).locator('sub')).toHaveText('2');
        await expectLowered(block.paragraphs.nth(1).locator('sub'));
        const own = block.paragraphs.nth(3).getByRole('link');
        await expect(own).toHaveText(['one']);
        await opensInSameTab(page, own, 'https://example.org/one');

        // The tags in the workflow: the box shows them as typed (Rule 10b).
        const manager = await pageAs(asUser, appContext, MANAGER, SERVER);
        let refs = await openReferences(manager, html.submissionId);
        await refs.expectLines(HTML);

        // A reference added after publication: the warning above the box,
        // "Saved", and the third paragraph at the next load (Rules 3, 10).
        refs = await openReferences(manager, first.submissionId);
        await expectTopToBottom([refs.publishedWarning(), refs.box()]);
        await refs.expectLines(TWO);
        await refs.typeLastLine('Beta trial 2021');
        await refs.save();
        block = await openPreprint(page, SERVER, first.submissionId, `Preprint ${tag}a`);
        await expect(block.paragraphs).toHaveText([...TWO, 'Beta trial 2021']);

        // Control: the item with no references has no "References" block,
        // read once its title is drawn (Rule 10).
        block = await openPreprint(page, SERVER, bare.submissionId, `Preprint ${tag}b`);
        await expect(block.block).toHaveCount(0);
        await expect(page.getByRole('heading', {name: 'References'})).toHaveCount(0);
        await expect(page.getByText('Zulu report 2019')).toHaveCount(0);
    });

    test('S4: the preprint server\'s References setting', async ({asUser, opsApi, page, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {manager: managerName, author: authorName} = await scratchServer(opsApi, tag);
        const [pub, draft] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}p`,
                context: tag,
                submitter: authorName,
                title: `Preprint ${tag}p`,
                citationsRaw: 'Alpha study 2020',
                published: true,
            }),
            opsApi.createSubmission({
                tag: `${tag}d`,
                context: tag,
                submitter: authorName,
                title: `Preprint ${tag}d`,
                submitted: false,
                ...DRAFT_FILE,
            }),
        ]);

        const manager = await pageAs(asUser, appContext, managerName, tag);
        const {page: authorPage} = await pageAs(asUser, appContext, authorName, tag);
        const cit = new WizardCitations(authorPage);
        const settings = new ReferencesSettings(manager.page, tag);
        const entry = new ReferencesPage(manager.page, manager.frame).menuEntry();
        const WITHOUT = ['Title', 'Keywords', 'Abstract'];

        // Control: before the first change the "Details" step has the box
        // with no required mark, and the posted preprint's Publication area
        // lists "References" (Rules 2, 8).
        await Promise.all([
            (async () => {
                await openDraft(authorPage, tag, draft.submissionId);
                await cit.expectStepFields([...WITHOUT, 'References']);
                await expect(cit.referencesRequiredMark()).toHaveCount(0);
            })(),
            (async () => {
                await openPreprintArea(manager, pub.submissionId);
                await expect(entry).toBeVisible();
            })(),
        ]);

        // "Do not request…": the box goes from "Details", the workflow's
        // entry stays (Rule 2; Settings bullet 1).
        await settings.open();
        await settings.expectLevel('ask');
        await settings.saveLevel('doNotRequest');
        await Promise.all([
            (async () => {
                await openDraft(authorPage, tag, draft.submissionId);
                await cit.expectStepFields(WITHOUT);
                await expect(cit.referencesBox()).toHaveCount(0);
            })(),
            (async () => {
                await openPreprintArea(manager, pub.submissionId);
                await expect(entry).toBeVisible();
            })(),
        ]);

        // Switched off: the entry goes too, still no box, and the preprint's
        // page keeps its block (Rules 2, 10).
        await settings.open();
        await settings.saveLevel('off');
        await Promise.all([
            (async () => {
                await openDraft(authorPage, tag, draft.submissionId);
                await cit.expectStepFields(WITHOUT);
                await expect(cit.referencesBox()).toHaveCount(0);
            })(),
            (async () => {
                await openPreprintArea(manager, pub.submissionId);
                await expect(entry).toHaveCount(0);
            })(),
            (async () => {
                const block = await openPreprint(page, tag, pub.submissionId, `Preprint ${tag}p`);
                await expect(block.paragraphs).toHaveText(['Alpha study 2020']);
            })(),
        ]);

        // "Require…": the stored list is back on the workflow's page; the
        // wizard's box is marked required, and an empty one is refused on
        // "Review", the message above "References" and "Submit" grayed out
        // (Rules 2, 8; Settings bullet 1).
        await settings.open();
        await settings.expectLevel('off');
        await settings.saveLevel('require');
        await Promise.all([
            (async () => {
                await (await openReferences(manager, pub.submissionId)).expectLines(['Alpha study 2020']);
            })(),
            (async () => {
                await openDraft(authorPage, tag, draft.submissionId);
                await expect(cit.referencesRequiredMark()).toHaveCount(1);
                await cit.expectLines([]);
                await walkToReview(authorPage);
                await cit.expectReviewReferences([]);
                await expect(cit.reviewWarnings()).toHaveText([TEXT.required]);
                await expectTopToBottom([
                    cit.reviewWarnings(),
                    cit.reviewItem().getByRole('heading', {name: 'References', exact: true}),
                ]);
                await expect(submitButton(authorPage)).toBeDisabled();
            })(),
        ]);

        // The refused box: the message under it (Rule 8).
        await gotoStep(authorPage, STEPS.details);
        await expect(cit.referencesError()).toHaveText(TEXT.required);
        await expectTopToBottom([cit.referencesBox(), cit.referencesError()]);

        // The box filled: the submission completes, and the manager's page
        // holds the line (Rule 8).
        await cit.fill('Gamma report 2022');
        await walkToReview(authorPage);
        await cit.expectReviewReferences(['Gamma report 2022']);
        await expect(cit.reviewWarnings()).toHaveCount(0);
        await confirmSubmit(authorPage);
        const refs = await openReferences(manager, draft.submissionId);
        await refs.expectLines(['Gamma report 2022']);

        // The workflow's page at "Require…": no required mark (the wizard's
        // above is the control), and it is saved empty (Rule 5).
        await expect(refs.requiredMark()).toHaveCount(0);
        await refs.fill([]);
        await refs.save();
        await refs.expectLines([]);
    });

    test('S5: no metadata lookup, a reference is its text alone', async ({asUser, opsApi, appContext}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const {manager: managerName, author} = await scratchServer(opsApi, tag);
        const ALPHA = 'Alpha study 2020. https://doi.org/10.1234/abcd';
        const BETA = 'Beta trial 2021 doi:10.1234/efgh';
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            title: `Preprint ${tag}s`,
            citationsRaw: ALPHA,
        });
        const manager = await pageAs(asUser, appContext, managerName, tag);

        // The "Metadata" settings: references are on, at "Ask…" (the
        // control), and under "References" stand the box and its three
        // choices alone (Rules 2, 6; Settings bullet 1).
        const settings = new ReferencesSettings(manager.page, tag);
        await settings.open();
        await settings.expectLevel('ask');
        await settings.expectOnlyTheLevels();

        // The "References" page, listed in the workflow: the box with its
        // help text, the reference whole, "Save", and nothing else (Rules
        // 3, 6).
        const refs = await openReferences(manager, submissionId);
        await refs.expectLines([ALPHA]);
        await refs.expectOnlyTheBox();

        // Another reference with a DOI: after a reload both lines as typed,
        // and still nothing beside the box (Rules 4, 6).
        await refs.typeLastLine(BETA);
        await refs.save();
        await manager.page.reload();
        await manager.frame.expectOpen(submissionId);
        await refs.expectLoaded();
        await refs.expectLines([ALPHA, BETA]);
        await refs.expectOnlyTheBox();
    });

    test('S6: no list of datasets in the workflow, a dataset is a reference', async ({asUser, opsApi, page, appContext}, testInfo) => {
        const tag = makeTag('s6', testInfo);
        const title = `Preprint ${tag}p`;
        const {manager: managerName, author} = await scratchServer(opsApi, tag);
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: author,
            title,
            published: true,
        });
        const manager = await pageAs(asUser, appContext, managerName, tag);

        // Control: before the "Save" the preprint's page has no "References"
        // block (Rule 10).
        let block = await openPreprint(page, tag, submissionId, title);
        await expect(block.block).toHaveCount(0);

        // The "Metadata" settings: an item "References", none for data
        // citations (Rule 6; Settings bullet 1).
        const settings = new ReferencesSettings(manager.page, tag);
        await settings.open();
        await expect(settings.itemNames().filter({hasText: /^\s*References\s*$/})).toHaveCount(1);
        await expect(settings.itemNames().filter({hasText: /data citation|dataset/i})).toHaveCount(0);

        // The Publication area: "References", and no page for datasets: the
        // pages are these and no other (Rule 6).
        await manager.frame.gotoEditorial(submissionId);
        await expect.poll(() => manager.frame.publicationPages(), {timeout: 30_000}).toEqual(PREPRINT_PAGES);

        // A dataset among the references: a line like the other (Rules 4, 6).
        const refs = new ReferencesPage(manager.page, manager.frame);
        await refs.open();
        await refs.expectLines([]);
        await refs.fill(['Alpha study 2020', DATASET]);
        await refs.save();
        await refs.expectLines(['Alpha study 2020', DATASET]);

        // The Reader's page: both, the dataset's address a link (Rules 6, 10).
        block = await openPreprint(page, tag, submissionId, title);
        await expect(block.paragraphs).toHaveText(['Alpha study 2020', DATASET]);
        const link = block.block.getByRole('link');
        await expect(link).toHaveText(['https://doi.org/10.1234/data']);
        await expect(link).toHaveAttribute('href', 'https://doi.org/10.1234/data');
    });

    test('S7: no list of datasets while submitting', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const locales = ['en', 'fr_CA'];
        const {manager, author} = await scratchServer(opsApi, tag, {
            context: {
                primaryLocale: 'en',
                supportedLocales: locales,
                supportedSubmissionLocales: locales,
                supportedFormLocales: locales,
            },
        });
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}d`,
            context: tag,
            submitter: author,
            title: `Preprint ${tag}d`,
            submitted: false,
            ...DRAFT_FILE,
        });
        const {page} = await pageAs(asUser, appContext, author, tag);
        const cit = new WizardCitations(page);
        await openDraft(page, tag, submissionId);

        // The "Details" step: these four fields and no list; the box with
        // its help text is the control, and so are the lists of the next
        // steps, read the same way (Rules 6, 8).
        await cit.expectStepFields(['Title', 'Keywords', 'Abstract', 'References']);
        await expect(cit.referencesHelp()).toBeVisible();
        await expect(cit.stepLists()).toHaveCount(0);

        // A dataset typed as a reference (Rules 6, 8).
        await cit.fill(['Alpha study 2020', DATASET]);
        await continueTo(page, STEPS.files);
        await expect(cit.stepLists()).not.toHaveCount(0, {timeout: 30_000});
        await continueTo(page, STEPS.contributors);
        await expect(cit.stepLists()).not.toHaveCount(0, {timeout: 30_000});
        await continueTo(page, STEPS.readers);
        await setRelationStatus(page);
        await openReview(page);

        // On "Review": the English "Details" lists the two lines under
        // "References" and no dataset apart from them; the French one has no
        // "References" (Rules 6, 8). Then submitted.
        const [ENGLISH, FRENCH] = ['Details (English)', 'Details (French (Canada))'];
        await cit.expectReviewReferences(['Alpha study 2020', DATASET], ENGLISH);
        await expect(cit.reviewItemNames(ENGLISH)).toHaveText(['Title', 'Keywords', 'Abstract', 'References']);
        await expect(cit.reviewItemNames(FRENCH)).toHaveText(['Title', 'Keywords', 'Abstract']);
        await confirmSubmit(page);

        // The Preprint Server Manager's list (Rules 1, 8).
        const refs = await openReferences(await pageAs(asUser, appContext, manager, tag), submissionId);
        await refs.expectLines(['Alpha study 2020', DATASET]);
    });

    test('S8: a new version copies the references', async ({asUser, opsApi, page, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const title = `Preprint ${tag}p`;
        const {manager: managerName, author} = await scratchServer(opsApi, tag);
        const FIRST = ['Alpha study 2020', 'Beta trial 2021'];
        const SECOND = ['Alpha study 2020', 'Gamma report 2022'];
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}p`,
            context: tag,
            submitter: author,
            title,
            citationsRaw: FIRST,
            published: true,
        });
        const manager = await pageAs(asUser, appContext, managerName, tag);
        const refs = await openReferences(manager, submissionId);
        await refs.expectLines(FIRST);

        // The new version, whose question is the one a page asks with (the
        // control of "nothing is asked" below, read the same way): it holds
        // the copied list (Rule 9).
        const dialog = await openNewVersionDialog(manager.page);
        await expect(questionWindow(manager.page)).toHaveCount(1);
        await createNewVersion(manager.page, {dialog});
        await manager.frame.expectVersion(2);
        await manager.frame.expectVersionLoaded();
        await refs.open();
        await refs.expectLines(FIRST);

        // Another version chosen with text not saved: nothing asked, and the
        // line is on neither version (Rule 1; Fields & validation).
        await refs.typeLastLine('Zeta draft 2025');
        await refs.chooseVersion(1);
        await expectNothingAsked(manager.page, manager.dialogs);
        await refs.expectLines(FIRST);
        await refs.chooseVersion(2);
        await refs.expectLines(FIRST);

        // Changes on the new version (Rules 5, 9).
        await refs.fill(SECOND);
        await refs.save();
        await refs.expectLines(SECOND);

        // What readers see meanwhile: version 1's list (Rules 1, 10).
        let block = await openPreprint(page, tag, submissionId, title);
        await expect(block.paragraphs).toHaveText(FIRST);

        // Version 2 posted with text not saved: the window does not mention
        // it, and the page lists what was saved (Rule 10; Fields &
        // validation).
        await refs.typeLastLine('Zeta draft 2025');
        const window = await openPostWindow(manager.page);
        await expect(window).toContainText('Are you sure you want to post this?');
        await expect(window).not.toContainText(/zeta|reference|saved/i);
        await confirmPost(manager.page);
        block = await openPreprint(page, tag, submissionId, title);
        await expect(block.paragraphs).toHaveText(SECOND);
        await expect(page.getByText('Zeta draft 2025')).toHaveCount(0);

        // Control: version 1 keeps its list, in the workflow and on its own
        // page, opened from the "Versions" list (Rules 1, 9).
        await openReferences(manager, submissionId);
        await refs.chooseVersion(1);
        await refs.expectLines(FIRST);
        await preprintVersionsList(page).getByRole('link', {name: /\(1\)\s*$/}).click();
        await expectVersionHead(page, 1);
        await expect(landingReferences(page).paragraphs).toHaveText(FIRST, {timeout: 30_000});
    });
});
